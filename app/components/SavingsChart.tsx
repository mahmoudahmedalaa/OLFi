import { getMilestoneControlColor } from '@/lib/ui-status-colors';
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Dimensions, TouchableOpacity } from 'react-native';
import Svg, { Path, Circle, Line, Text as SvgText, Defs, LinearGradient as SvgGradient, Stop, Mask, Rect, G } from 'react-native-svg';
import Animated, { useSharedValue, useAnimatedProps, withTiming, Easing, withDelay } from 'react-native-reanimated';
import { Colors, BorderRadius } from '@/lib/constants';
import { useTheme } from '@/lib/theme-context';
import { formatMoneyAED as formatAED } from '@/lib/presentation';
import { buildSavingsMilestones, type SavingsMilestoneKey } from '@/lib/savings-chart-milestones';

const CHART_WIDTH = Dimensions.get('window').width - 80;
const CHART_HEIGHT = 180;
const PADDING = { top: 20, right: 20, bottom: 30, left: 55 };
const MILESTONE_COLORS: Record<SavingsMilestoneKey, string> = {
    break_even: '#F59E0B',
    peak: '#60A5FA',
    final: Colors.brand.emerald,
};

interface DataPoint {
    month: number;
    cumulativeSavings: number;
}

interface SavingsChartProps {
    data: DataPoint[];
    processingFee: number;
    breakEvenMonth?: number | null;
}

const AnimatedRect = Animated.createAnimatedComponent(Rect);

export default function SavingsChart({ data, processingFee, breakEvenMonth }: SavingsChartProps) {
    const { theme } = useTheme();
    const [selectedKey, setSelectedKey] = useState<SavingsMilestoneKey>('final');
    const animatedMaskWidth = useSharedValue(0);
    const milestones = useMemo(
        () => buildSavingsMilestones(data, breakEvenMonth, processingFee),
        [data, breakEvenMonth, processingFee],
    );
    const selected = milestones.find((milestone) => milestone.key === selectedKey) || milestones.at(-1);

    useEffect(() => {
        animatedMaskWidth.value = 0;
        animatedMaskWidth.value = withDelay(300, withTiming(CHART_WIDTH, {
            duration: 1000,
            easing: Easing.out(Easing.cubic),
        }));
    }, [data, animatedMaskWidth]);

    useEffect(() => {
        if (!milestones.some((milestone) => milestone.key === selectedKey)) setSelectedKey('final');
    }, [milestones, selectedKey]);

    const animatedRectProps = useAnimatedProps(() => ({ width: animatedMaskWidth.value }));
    if (data.length < 2 || !selected) return null;

    const plotWidth = CHART_WIDTH - PADDING.left - PADDING.right;
    const plotHeight = CHART_HEIGHT - PADDING.top - PADDING.bottom;
    const maxMonth = Math.max(...data.map((point) => point.month));
    const minSavings = Math.min(...data.map((point) => point.cumulativeSavings), 0);
    const maxSavings = Math.max(0, ...data.map((point) => point.cumulativeSavings));
    const savingsRange = maxSavings - minSavings || 1;
    const scaleX = (month: number) => PADDING.left + (Math.min(Math.max(month, 0), maxMonth) / maxMonth) * plotWidth;
    const scaleY = (savings: number) => PADDING.top + plotHeight - ((savings - minSavings) / savingsRange) * plotHeight;
    const linePath = `M ${data.map((point) => `${scaleX(point.month)},${scaleY(point.cumulativeSavings)}`).join(' L ')}`;
    const zeroY = scaleY(0);
    const areaPath = `${linePath} L ${scaleX(data.at(-1)!.month)},${zeroY} L ${scaleX(data[0].month)},${zeroY} Z`;
    const yLabels = Array.from({ length: 5 }, (_, index) => {
        const value = minSavings + (savingsRange / 4) * index;
        return { value: Math.round(value), y: scaleY(value) };
    });
    const xLabels = [data[0].month, Math.round(maxMonth / 2), maxMonth].map((month) => ({ month, x: scaleX(month) }));
    const selectedX = scaleX(selected.month);
    const formatK = (value: number) => Math.abs(value) >= 1000 ? `${Math.round(value / 1000)}K` : `${value}`;
    const formatMonth = (month: number) => month < 1 ? '<1 month' : `Month ${Math.round(month)}`;

    return (
        <View style={{ backgroundColor: theme.colors.card, borderRadius: BorderRadius.lg, padding: 16, borderWidth: 1, borderColor: theme.colors.border }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: theme.colors.textTertiary, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Cumulative savings or loss
            </Text>

            <View style={{ backgroundColor: theme.colors.bg, borderRadius: BorderRadius.md, padding: 12, marginTop: 12, marginBottom: 8 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 13, fontWeight: '700', color: MILESTONE_COLORS[selected.key] }}>{selected.label}</Text>
                        <Text style={{ fontSize: 11, color: theme.colors.textTertiary, marginTop: 2 }}>{formatMonth(selected.month)}</Text>
                    </View>
                    <Text style={{ fontSize: 17, fontWeight: '700', color: theme.colors.textPrimary }}>{formatAED(selected.value)}</Text>
                </View>
                <Text style={{ fontSize: 12, lineHeight: 17, color: theme.colors.textSecondary, marginTop: 8 }}>{selected.explanation}</Text>
            </View>

            <Text style={{ fontSize: 10, color: theme.colors.textTertiary, marginBottom: 2 }}>Tap a point to explore the timeline</Text>

            <Svg width={CHART_WIDTH} height={CHART_HEIGHT}>
                <Defs>
                    <SvgGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0" stopColor={Colors.brand.emerald} stopOpacity="0.3" />
                        <Stop offset="1" stopColor={Colors.brand.emerald} stopOpacity="0.02" />
                    </SvgGradient>
                    <Mask id="revealMask">
                        <AnimatedRect x="0" y="0" height={CHART_HEIGHT} fill="white" animatedProps={animatedRectProps} />
                    </Mask>
                </Defs>

                {yLabels.map((item, index) => <Line key={index} x1={PADDING.left} y1={item.y} x2={CHART_WIDTH - PADDING.right} y2={item.y} stroke={theme.colors.border} strokeWidth={0.5} strokeDasharray="4,4" />)}
                {minSavings < 0 && <Line x1={PADDING.left} y1={zeroY} x2={CHART_WIDTH - PADDING.right} y2={zeroY} stroke={theme.colors.textTertiary} strokeWidth={1} strokeDasharray="6,3" />}
                <Path d={areaPath} fill="url(#areaGradient)" mask="url(#revealMask)" />
                <Path d={linePath} fill="none" stroke={Colors.brand.emerald} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" mask="url(#revealMask)" />

                <Line x1={selectedX} y1={PADDING.top} x2={selectedX} y2={PADDING.top + plotHeight} stroke={MILESTONE_COLORS[selected.key]} strokeWidth={1.5} strokeDasharray="4,3" />
                {milestones.map((milestone) => {
                    const active = milestone.key === selected.key;
                    const x = scaleX(milestone.month);
                    const y = scaleY(milestone.value);
                    return (
                        <G key={milestone.key} onPress={() => setSelectedKey(milestone.key)}>
                            <Circle cx={x} cy={y} r={15} fill="transparent" />
                            <Circle cx={x} cy={y} r={active ? 6 : 4} fill={MILESTONE_COLORS[milestone.key]} stroke="#fff" strokeWidth={2} />
                        </G>
                    );
                })}

                {yLabels.map((item, index) => <SvgText key={index} x={PADDING.left - 8} y={item.y + 4} fontSize={10} fill={theme.colors.textTertiary} textAnchor="end">{formatK(item.value)}</SvgText>)}
                {xLabels.map((item, index) => <SvgText key={index} x={item.x} y={CHART_HEIGHT - 5} fontSize={10} fill={theme.colors.textTertiary} textAnchor="middle">{item.month}mo</SvgText>)}
            </Svg>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                {milestones.map((milestone) => {
                    const active = milestone.key === selected.key;
                    const controlColor = getMilestoneControlColor(milestone.key, theme.isDark);
                    return (
                        <TouchableOpacity
                            key={milestone.key}
                            onPress={() => setSelectedKey(milestone.key)}
                            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 7, minHeight: 48, borderRadius: 8, borderWidth: 1, borderColor: active ? controlColor : theme.colors.border, backgroundColor: active ? `${controlColor}18` : theme.colors.bg }}
                        >
                            <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: controlColor }} />
                            <Text numberOfLines={1} style={{ fontSize: 10, fontWeight: active ? '700' : '500', color: active ? theme.colors.textPrimary : theme.colors.textTertiary }}>
                                {milestone.label}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>
        </View>
    );
}
