// AED at the boundary. Rates are nominal annual percentages, e.g. 6 for 6%.
export interface DebtInput {
  id: string
  balance: number
  kind?: string
  payoff?: number
  settlementFee?: number
  settlementFeeTreatment?: 'upfront' | 'financed'
  payoffIncludesFee?: boolean
  monthlyPayment?: number
  remainingAsOf?: string|null // UTC date. Omission means the caller verified the plan.
  remainingMonths?: number
  annualRate?: number
  schedule?: readonly number[]
}
export interface RefinanceInput {
  valuationDate: string
  debts: readonly DebtInput[]
  annualRate: number
  months: number
  upfrontFees?: number
  financedFees?: number
  funding?: number // net proceeds available to settle old debts
}
export interface RefinanceResult {
  debtIds: string[]
  valuationDate: string
  principal: number
  payoff: number
  monthlyPayment: number
  monthlySavings: number
  totalOld: number
  totalNew: number
  netSavings: number
  breakEvenMonth: number | null
  incomplete: boolean
  warnings: string[]
  timeline: {month:number, oldPayment:number, newPayment:number, cumulativeSavings:number}[]
  annualRate: number
  months: number
}
export interface ProductInput {
  minRate:number|null
  maxRate?:number|null
  minMonths?:number|null
  maxMonths:number|null
  processingPct:number|null
  minFee?:number
  maxFee?:number
  minAmount?:number|null
  maxAmount?:number|null
}

function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message)
}
function validRate(n: number) {
  check(Number.isFinite(n) && n >= 0, 'Enter a valid rate or an explicit zero.')
  return n
}
function term(n: number) {
  // Resource guard for untrusted input, independent of lender eligibility.
  check(Number.isInteger(n) && n > 0 && n <= 1200, 'Enter a valid remaining payment count.')
  return n
}
function round(n: number) {
  check(Number.isFinite(n) && n >= 0 && n < 1e14, 'Invalid amount.')
  return Math.round(n + Number.EPSILON * n)
}
function fils(n:number) {
  check(Number.isFinite(n), 'Enter an amount or an explicit zero.')
  return round(n * 100)
}
function installment(p:number, rate:number, months:number) {
  const r = validRate(rate)/1200
  term(months)
  const due = round(r ? p*r / -Math.expm1(-months*Math.log1p(r)) : p/months)
  check(due > 0, 'Payment is too small.')
  return due
}
export function payment(principal:number, annualRate:number, months:number) {
  return installment(fils(principal), annualRate, months)/100
}
function amortize(balance:number, rate:number, months:number|null, due:number, warnings?:string[]) {
  const payments:number[] = []
  for (let i=1; i<=(months??1200); i++) {
    const charge = round(balance*rate/1200)
    check(due > charge, 'Payment does not reduce the balance.')
    const owed = round(balance + charge)
    const paid = i === months ? owed : Math.min(owed,due)
    payments.push(paid)
    balance = owed-paid
    if (!balance) {
      if (months!==null && (i !== months || Math.abs(paid-due)>months))
        warnings?.push('Estimated payoff timing or final payment differs from the stated plan.')
      break
    }
  }
  check(balance===0,'Card repayment would exceed 1,200 months.')
  return payments
}
function oldPlan(d:DebtInput, warnings:string[]) {
  const balance = fils(d.balance)
  check(balance>0, 'Enter a positive outstanding balance.')
  if (d.schedule !== undefined) {
    check(Array.isArray(d.schedule), 'Invalid payment schedule.')
    term(d.schedule.length)
    const plan = Array.from(d.schedule, fils)
    check(plan.reduce((sum,n)=>sum+n,0)>=balance, 'Schedule does not cover the balance.')
    return plan
  }
  const due = fils(d.monthlyPayment!)
  check(due>0, 'Enter a monthly payment.')
  if (/card|revolving/i.test(d.kind ?? '')) {
    check(d.annualRate!=null,'Enter the annual card rate.')
    warnings.push('Card estimate assumes fixed payments and no new spending.')
    return amortize(balance,validRate(d.annualRate),null,due)
  }
  const months = term(d.remainingMonths!)
  if (d.annualRate === undefined) {
    warnings.push('Existing rate unknown. Assumes equal payments through maturity.')
    check(due*months>=balance, 'Payments do not cover the balance.')
    return Array<number>(months).fill(due)
  }
  return amortize(balance,validRate(d.annualRate),months,due,warnings)
}
function settlement(debts:readonly DebtInput[], warnings:string[]) {
  check(Array.isArray(debts) && debts.length && debts.length<=500, 'Invalid debt selection.')
  let total=0
  for (const d of debts) {
    check(typeof d.id==='string' && d.id.trim() && d.id===d.id.trim(), 'Invalid debt ID.')
    if (d.payoff===undefined) {
      check(!d.payoffIncludesFee,'Provide an inclusive payoff quote.')
      warnings.push('Estimate uses outstanding balance where a payoff quote is missing.')
    }
    const quote=fils(d.payoff===undefined ? d.balance : d.payoff)
    check(quote>0,'Invalid payoff.')
    if (d.settlementFee===undefined && !d.payoffIncludesFee)
      warnings.push('Estimate excludes unknown settlement fees.')
    const fee=fils(d.settlementFee===undefined ? 0 : d.settlementFee)
    const cash=d.settlementFeeTreatment==='upfront'
    check(cash || d.settlementFeeTreatment===undefined || d.settlementFeeTreatment==='financed','Invalid fee treatment.')
    check(!fee || d.payoffIncludesFee || d.settlementFeeTreatment!==undefined,'Choose upfront or financed for the settlement fee.')
    check(!cash || !d.payoffIncludesFee,'Separate the cash fee from the payoff first.')
    total=round(total+quote+(cash || d.payoffIncludesFee ? 0 : fee))
  }
  return total
}
export function calculateRefinance(input:RefinanceInput):RefinanceResult {
  const {valuationDate, debts, annualRate, months}=input
  check(/^\d{4}-\d{2}-\d{2}$/.test(valuationDate) && Number.isFinite(Date.parse(valuationDate)) &&
    new Date(valuationDate).toISOString().slice(0,10)===valuationDate,'Invalid valuation date.')
  const warnings:string[]=[]
  const payoff=settlement(debts,warnings)
  if (debts.some(d=>d.remainingAsOf!==undefined && d.remainingAsOf!==valuationDate))
    warnings.push('Remaining payment count is unconfirmed for the valuation date.')
  const debtIds=debts.map(d=>d.id)
  check(new Set(debtIds).size===debts.length,'Duplicate debt selection.')
  Object.freeze(debtIds)
  check(input.funding===undefined || fils(input.funding)===payoff,'Funding must match the total payoff.')
  if (input.upfrontFees===undefined || input.financedFees===undefined)
    warnings.push('Estimate excludes unknown replacement fees.')
  const upfront=debts.reduce((sum,d)=>d.settlementFeeTreatment==='upfront'
    ? round(sum+fils(d.settlementFee??0)) : sum, fils(input.upfrontFees===undefined ? 0 : input.upfrontFees))
  const principal=round(payoff+fils(input.financedFees===undefined ? 0 : input.financedFees))
  const due=installment(principal,annualRate,months)
  const replacement=amortize(principal,annualRate,months,due)
  const plans=debts.map(d=>oldPlan(d,warnings))
  const horizon=Math.max(months,...plans.map(plan=>plan.length))
  const timeline:RefinanceResult['timeline']=[]
  let totalOld=0, totalNew=0, crossing=0
  for(let month=0;month<=horizon;month++) {
    const oldPayment=plans.reduce((sum,plan)=>sum+(plan[month-1]??0),0)
    const newPayment=month===0 ? upfront : replacement[month-1]??0
    totalOld=round(totalOld+oldPayment)
    totalNew=round(totalNew+newPayment)
    if (totalOld<totalNew) crossing=month+1
    timeline.push({month,oldPayment:oldPayment/100,newPayment:newPayment/100,cumulativeSavings:(totalOld-totalNew)/100})
  }
  return {valuationDate,debtIds,annualRate,months,principal:principal/100,payoff:payoff/100,
    monthlyPayment:timeline[1].newPayment,
    monthlySavings:(fils(timeline[1].oldPayment)-replacement[0])/100,
    totalOld:totalOld/100,totalNew:totalNew/100,netSavings:(totalOld-totalNew)/100,
    breakEvenMonth:crossing>horizon ? null : crossing,
    incomplete:warnings.length>0,warnings:[...new Set(warnings)],timeline}
}
function midpoint(min:number,max:number) {
  check(validRate(min)<=validRate(max),'Invalid rate range.')
  return min+(max-min)/2
}
export function calculateRange(input:RefinanceInput,maxRate:number) {
  const mid=midpoint(input.annualRate,maxRate)
  return {min:calculateRefinance(input),midpoint:calculateRefinance({...input,annualRate:mid}),
    max:calculateRefinance({...input,annualRate:maxRate})}
}
export function compareProduct(debts:readonly DebtInput[],p:ProductInput,valuationDate:string,months?:number) {
  check(p.minRate!=null && p.maxMonths!=null && p.processingPct!=null,'Missing product rate, term or fee.')
  const annualRate=midpoint(p.minRate,p.maxRate??p.minRate)
  const count=term(months===undefined ? p.maxMonths : months)
  check(count<=term(p.maxMonths) && count>=term(p.minMonths??1),'Term outside product limits.')
  const amount=settlement(debts,[])
  check(amount>=fils(p.minAmount??0) && (p.maxAmount==null || amount<=fils(p.maxAmount)),'Amount outside product limits.')
  const floor=fils(p.minFee??0), cap=p.maxFee==null ? Infinity : fils(p.maxFee)
  check(floor<=cap,'Invalid fee range.')
  const processingFee=Math.min(cap,Math.max(floor,round(amount*validRate(p.processingPct)/100)))/100
  return {...calculateRefinance({debts,valuationDate,annualRate,months:count,upfrontFees:processingFee,financedFees:0}),processingFee}
}
