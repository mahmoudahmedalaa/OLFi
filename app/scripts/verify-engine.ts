import assert from 'node:assert/strict'
import { calculateRefinance as calc, calculateRange, compareProduct, payment } from '../../supabase/functions/_shared/refinance'

const debt={id:'one', balance:10000, payoff:10000, settlementFee:0, monthlyPayment:900,remainingMonths:12}
const base={debts:[debt,{...debt,id:'two'}],valuationDate:'2026-12-20',annualRate:12,months:48,upfrontFees:0,financedFees:0}
const reversal=calc(base)
assert.equal(reversal.totalOld,21600)
assert.equal(reversal.monthlyPayment,526.68)
assert.equal(reversal.timeline[13].oldPayment,0)
assert.equal(reversal.monthlySavings,1273.32)
assert.equal(reversal.breakEvenMonth,null)
assert.equal(reversal.incomplete,true)
assert.equal(reversal.netSavings,-3680.38)
assert.equal(reversal.timeline[48].cumulativeSavings,reversal.netSavings)
const small={...base,annualRate:0,months:3,debts:[{id:'a',balance:100,payoff:100,settlementFee:0,schedule:[25,25,25,35]}]}
const exact=calc(small)
assert.equal(exact.incomplete,false)
assert.equal(exact.netSavings,10)
assert.equal(exact.monthlySavings,-8.33)
assert.equal(exact.timeline[3].newPayment,33.34)
assert.equal(exact.breakEvenMonth,4)
assert.equal(exact.timeline.length,5)
assert.ok(Object.isFrozen(exact.debtIds))
const feeDebt={...small.debts[0],settlementFee:3}
assert.equal(calc({...small,debts:[{...feeDebt,settlementFeeTreatment:"financed"}],upfrontFees:2,financedFees:1}).netSavings,4)
assert.equal(calc({...small,debts:[{...feeDebt,payoffIncludesFee:true}]}).netSavings,10)
assert.equal(calc({...small,debts:[{...debt,annualRate:0}]}).timeline[12].oldPayment,100)
assert.equal(calc({...small,debts:[{...debt,payoff:undefined}]}).incomplete,true)
assert.equal(calc({...small,financedFees:undefined}).incomplete,true)
assert.equal(payment(100,0,3),33.33)
const product={minRate:0,maxRate:12,maxMonths:60,processingPct:1,minFee:2,maxFee:5}
assert.equal(compareProduct(small.debts,product,base.valuationDate).processingFee,2)
assert.equal(compareProduct(base.debts,product,base.valuationDate).processingFee,5)
assert.equal(compareProduct(base.debts,product,base.valuationDate).annualRate,6)
assert.equal(compareProduct(base.debts,product,base.valuationDate).months,60)
assert.throws(()=>compareProduct(base.debts,{...product,maxAmount:19999},base.valuationDate))
assert.throws(()=>compareProduct(base.debts,{...product,processingPct:null},base.valuationDate))
const range=calculateRange(small,12)
assert.ok(range.min.totalNew<range.midpoint.totalNew && range.midpoint.totalNew<range.max.totalNew)
for(const change of [{months:0},{months:1.1},{annualRate:NaN},{funding:99},{funding:101},
  {valuationDate:'2026-02-29'},{debts:[debt,debt]},{debts:[{id:'a',balance:10,kind:'card'}]},
  {debts:[{...debt,annualRate:120}]}]) assert.throws(()=>calc({...small,...change}))
console.log('Refinance engine checks passed',reversal.netSavings)
assert.throws(()=>calc({...small,debts:[{...feeDebt,schedule:[99]}]}))
const ahmed=calc({...base,annualRate:5.99,upfrontFees:1522.50,
  debts:[[85000,3230,31,850],[22000,1350,24,220],[38000,1850,22,380]].map(([balance,due,count,fee],i)=>({
    id:String(i),balance,payoff:balance,schedule:Array<number>(count).fill(due),
    settlementFee:fee,settlementFeeTreatment:'upfront' as const
  }))})
assert.equal(ahmed.totalOld,173230)
assert.equal(ahmed.principal,145000)
assert.equal(ahmed.timeline[0].newPayment,2972.50)
assert.equal(ahmed.netSavings,6833.60)
assert.throws(()=>calc({...small,debts:[feeDebt]}),/settlement fee/)
const card={id:'c',kind:'credit_card',balance:22000,annualRate:35.88,monthlyPayment:1350,remainingMonths:12}
const paid=calc({...small,debts:[card]})
assert.equal(paid.totalOld,30612.89)
assert.equal(paid.timeline.length,24)
assert.equal(paid.timeline[23].oldPayment,912.89)
assert.ok(paid.warnings.some(w=>w.includes('no new spending')))
for(const change of [{annualRate:undefined},{monthlyPayment:undefined},{monthlyPayment:650},{monthlyPayment:1,annualRate:0}])
  assert.throws(()=>calc({...small,debts:[{...card,...change}]}))
for(const remainingAsOf of [null,'2026-12-19',small.valuationDate]) {
  const result=calc({...small,debts:[{...small.debts[0],kind:'card',remainingAsOf}]})
  assert.equal(result.totalOld,110)
  assert.equal(result.incomplete,remainingAsOf!==small.valuationDate)
}
assert.ok(calc({...small,debts:[{...small.debts[0],settlementFee:undefined}]}).incomplete)
