import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { COLORS, FONTS } from '../theme';
import { CategorySummary } from '../utils/finance';
import { CurrencyCode } from '../types';
import { formatMoney } from '../utils/format';

interface DonutProps {
  items: CategorySummary[];
  total: number;
  currency: CurrencyCode;
  size?: number;
  strokeWidth?: number;
  centerLabel?: string;
}

export const DonutBreakdownChart: React.FC<DonutProps> = ({
  items,
  total,
  currency,
  size = 148,
  strokeWidth = 18,
  centerLabel = 'Spent',
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  let cumulativeOffset = 0;
  const slices = total > 0 ? items.slice(0, 6) : [];

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={COLORS.cardMuted}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <G transform={`rotate(-90 ${center} ${center})`}>
          {slices.map((item) => {
            const frac = item.spent / total;
            const dash = Math.max(4, frac * circumference - 3);
            const dashOffset = -cumulativeOffset;
            cumulativeOffset += frac * circumference;
            return (
              <Circle
                key={item.category}
                cx={center}
                cy={center}
                r={radius}
                stroke={item.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
                fill="none"
              />
            );
          })}
        </G>
      </Svg>
      <View style={styles.donutCenter}>
        <Text style={styles.donutLabel}>{centerLabel}</Text>
        <Text style={styles.donutAmount} numberOfLines={1} adjustsFontSizeToFit>
          {formatMoney(total, currency, { compact: total >= 10000 })}
        </Text>
      </View>
    </View>
  );
};

interface SplitBarProps {
  essentialsPct: number;
  savingsPct: number;
  spendingPct: number;
  height?: number;
}

export const PaycheckSplitBar: React.FC<SplitBarProps> = ({
  essentialsPct,
  savingsPct,
  spendingPct,
  height = 18,
}) => {
  const total = Math.max(1, essentialsPct + savingsPct + spendingPct);
  return (
    <View style={[styles.splitWrap, { height }]}>
      <View style={{ flex: essentialsPct / total, backgroundColor: COLORS.teal, height }} />
      <View style={{ flex: savingsPct / total, backgroundColor: COLORS.lavender, height }} />
      <View style={{ flex: spendingPct / total, backgroundColor: COLORS.amber, height }} />
    </View>
  );
};

const styles = StyleSheet.create({
  donutCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  donutLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 11,
    color: COLORS.inkMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  donutAmount: {
    fontFamily: FONTS.extraBold,
    fontSize: 19,
    color: COLORS.ink,
    marginTop: 1,
  },
  splitWrap: {
    flexDirection: 'row',
    width: '100%',
    borderRadius: 999,
    overflow: 'hidden',
    gap: 2,
    backgroundColor: COLORS.cardMuted,
  },
});
