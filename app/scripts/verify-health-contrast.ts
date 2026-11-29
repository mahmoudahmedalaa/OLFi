import assert from 'node:assert/strict';
import { Colors } from '../lib/constants';
import { getHealthScore } from '../lib/refinance-calculator';
import { getHealthPresentationColor, primaryActionColors } from '../lib/ui-status-colors';

function rgb(hex: string): number[] {
    return [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16));
}

function luminance(channels: number[]): number {
    const linear = channels.map(channel => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}

function contrast(foreground: number[], background: number[]): number {
    const light = Math.max(luminance(foreground), luminance(background));
    const dark = Math.min(luminance(foreground), luminance(background));
    return (light + 0.05) / (dark + 0.05);
}

const levels = [15.8, 29.2, 40, 55];
const expectedLevels = ['excellent', 'good', 'fair', 'poor'];

for (const isDark of [true, false]) {
    const card = rgb(isDark ? Colors.dark.secondary : Colors.light.secondary);
    const track = rgb(isDark ? Colors.dark.tertiary : Colors.light.surface);
    for (const [index, dti] of levels.entries()) {
        const health = getHealthScore(dti);
        assert.equal(health.score, expectedLevels[index]);
        const foreground = rgb(getHealthPresentationColor(health, isDark));
        const textRatio = contrast(foreground, card);
        const barRatio = contrast(foreground, track);
        // The card renders a 0x20 alpha tint behind the semantic icon.
        const iconBackground = card.map((channel, channelIndex) =>
            channel * (1 - 32 / 255) + foreground[channelIndex] * (32 / 255),
        );
        const iconRatio = contrast(foreground, iconBackground);
        const context = `${isDark ? 'dark' : 'light'} ${health.score}`;
        assert.ok(textRatio >= 4.5, `${context} text contrast ${textRatio.toFixed(2)} must be >=4.5`);
        assert.ok(barRatio >= 3, `${context} bar contrast ${barRatio.toFixed(2)} must be >=3`);
        assert.ok(iconRatio >= 3, `${context} icon contrast ${iconRatio.toFixed(2)} must be >=3`);
        console.log(`${context}: text ${textRatio.toFixed(2)}, icon ${iconRatio.toFixed(2)}, bar ${barRatio.toFixed(2)}`);
    }
}

const buttonTextRatio = contrast(rgb(primaryActionColors.foreground), rgb(primaryActionColors.background));
assert.ok(buttonTextRatio >= 4.5, `Primary action text contrast ${buttonTextRatio.toFixed(2)} must be >=4.5`);
// Keep the calculator's original data contract; colours are a rendering concern.
assert.equal(getHealthScore(15.8).color, '#011819');
console.log(`Primary action contrast: ${buttonTextRatio.toFixed(2)}. All health-state/theme contrast checks passed.`);
