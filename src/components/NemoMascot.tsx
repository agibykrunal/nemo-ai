import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { NemoMood } from '../types';

interface NemoMascotProps {
  mood?: NemoMood;
  size?: number;
  showJar?: boolean;
  showShadow?: boolean;
  showSparkles?: boolean;
}

export const NemoMascot: React.FC<NemoMascotProps> = ({
  mood = 'happy',
  size = 110,
  showJar = false,
  showShadow = true,
  showSparkles = true,
}) => {
  const floatAnim = useRef(new Animated.Value(0)).current;
  const tiltAnim = useRef(new Animated.Value(0)).current;
  const talkAnim = useRef(new Animated.Value(0)).current;
  const sparkleAnim = useRef(new Animated.Value(0)).current;
  const [blinking, setBlinking] = useState(false);

  // Idle floating + mood-based motion
  useEffect(() => {
    const duration =
      mood === 'excited' || mood === 'celebrating'
        ? 950
        : mood === 'talking'
        ? 620
        : mood === 'calm'
        ? 2400
        : 1700;

    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    const tiltLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(tiltAnim, {
          toValue: 1,
          duration: mood === 'waving' ? 520 : mood === 'thinking' ? 1800 : 2100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(tiltAnim, {
          toValue: -1,
          duration: mood === 'waving' ? 520 : mood === 'thinking' ? 1800 : 2100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    const sparkleLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(sparkleAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(sparkleAnim, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    floatLoop.start();
    tiltLoop.start();
    sparkleLoop.start();

    return () => {
      floatLoop.stop();
      tiltLoop.stop();
      sparkleLoop.stop();
    };
  }, [mood, floatAnim, tiltAnim, sparkleAnim]);

  // Talking mouth bounce pulse
  useEffect(() => {
    if (mood !== 'talking') {
      talkAnim.setValue(0);
      return;
    }
    const talkLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(talkAnim, { toValue: 1, duration: 220, useNativeDriver: false }),
        Animated.timing(talkAnim, { toValue: 0, duration: 220, useNativeDriver: false }),
      ])
    );
    talkLoop.start();
    return () => talkLoop.stop();
  }, [mood, talkAnim]);

  // Natural blinking timer
  useEffect(() => {
    if (mood === 'celebrating' || mood === 'excited' || mood === 'calm') {
      setBlinking(false);
      return;
    }
    const interval = setInterval(() => {
      setBlinking(true);
      setTimeout(() => setBlinking(false), 140);
    }, 3400);
    return () => clearInterval(interval);
  }, [mood]);

  const amplitude =
    mood === 'celebrating' || mood === 'excited'
      ? -9
      : mood === 'talking'
      ? -5
      : mood === 'calm'
      ? -3
      : -5.5;

  const translateY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, amplitude],
  });

  const scaleY = floatAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 1.03, 0.99],
  });

  const rotate = tiltAnim.interpolate({
    inputRange: [-1, 1],
    outputRange:
      mood === 'thinking'
        ? ['-5deg', '3deg']
        : mood === 'curious'
        ? ['-6deg', '-1deg']
        : mood === 'waving' || mood === 'celebrating'
        ? ['-4deg', '4deg']
        : ['-2deg', '2deg'],
  });

  const shadowScale = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.84],
  });

  const sparkleOpacity = sparkleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 1],
  });

  const ink = '#1E2A30';
  const showHappyArcEyes = mood === 'celebrating' || mood === 'excited' || mood === 'calm';
  const isWaving = mood === 'waving' || mood === 'celebrating' || mood === 'excited';
  const isWorried = mood === 'worried';

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {showSparkles && (mood === 'celebrating' || mood === 'excited' || mood === 'waving' || showJar) && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            inset: 0,
            opacity: sparkleOpacity,
          }}
        >
          <Svg width={size} height={size} viewBox="0 0 140 140">
            <Path
              d="M22 30 L24.5 23 L27 30 L34 32.5 L27 35 L24.5 42 L22 35 L15 32.5 Z"
              fill="#FFC947"
            />
            <Path
              d="M114 22 L116 16 L118 22 L124 24 L118 26 L116 32 L114 26 L108 24 Z"
              fill="#FFC947"
            />
            <Circle cx="122" cy="54" r="3.4" fill="#9B82FF" opacity={0.85} />
            <Circle cx="18" cy="64" r="2.8" fill="#FF7A96" opacity={0.85} />
            {mood === 'celebrating' && (
              <>
                <Circle cx="36" cy="16" r="3" fill="#00C4B3" />
                <Circle cx="102" cy="15" r="2.8" fill="#FF7A96" />
                <Path
                  d="M108 78 L110 73 L112 78 L117 80 L112 82 L110 87 L108 82 L103 80 Z"
                  fill="#9B82FF"
                />
              </>
            )}
          </Svg>
        </Animated.View>
      )}

      <Animated.View
        style={{
          transform: [{ translateY }, { rotate }, { scaleY }],
        }}
      >
        <Svg width={size} height={size} viewBox="0 0 140 140">
          <Defs>
            <RadialGradient id="nemoBody" cx="38%" cy="30%" r="72%">
              <Stop offset="0%" stopColor="#9AF7EA" />
              <Stop offset="48%" stopColor="#12CFC0" />
              <Stop offset="100%" stopColor="#00897B" />
            </RadialGradient>
            <RadialGradient id="nemoBelly" cx="50%" cy="40%" r="60%">
              <Stop offset="0%" stopColor="#E6FBF8" stopOpacity="0.95" />
              <Stop offset="100%" stopColor="#B8F0E8" stopOpacity="0.2" />
            </RadialGradient>
            <RadialGradient id="coinGlow" cx="35%" cy="30%" r="70%">
              <Stop offset="0%" stopColor="#FFF4B8" />
              <Stop offset="60%" stopColor="#FFC947" />
              <Stop offset="100%" stopColor="#E6A100" />
            </RadialGradient>
          </Defs>

          {/* Stubby legs */}
          <Ellipse cx="52" cy="112" rx="11" ry="8" fill="#008E80" />
          <Ellipse cx="88" cy="112" rx="11" ry="8" fill="#008E80" />

          {/* Left arm */}
          {isWaving ? (
            <Path
              d="M28 68 C14 56 12 40 24 38 C32 37 36 52 38 64 Z"
              fill="url(#nemoBody)"
            />
          ) : (
            <Ellipse cx="28" cy="79" rx="10" ry="14" transform="rotate(24 28 79)" fill="#009E90" />
          )}

          {/* Right arm */}
          {mood === 'celebrating' ? (
            <Path
              d="M112 68 C126 56 128 40 116 38 C108 37 104 52 102 64 Z"
              fill="url(#nemoBody)"
            />
          ) : (
            <Ellipse cx="112" cy="79" rx="10" ry="14" transform="rotate(-24 112 79)" fill="#009E90" />
          )}

          {/* Cute tiny sprout fin on top */}
          <Path
            d="M70 25 C67 13 55 10 53 18 C51 24 62 27 69 27 Z"
            fill="#00B0A0"
          />
          <Path
            d="M71 25 C75 11 88 10 89 19 C90 25 78 27 71 27 Z"
            fill="#3CE0D0"
          />

          {/* Main round blob body */}
          <Path
            d="M70 24 C105 24 118 46 118 74 C118 102 99 116 70 116 C41 116 22 102 22 74 C22 46 35 24 70 24 Z"
            fill="url(#nemoBody)"
          />

          {/* Soft glossy forehead highlight */}
          <Ellipse
            cx="50"
            cy="42"
            rx="16"
            ry="7.5"
            transform="rotate(-20 50 42)"
            fill="#FFFFFF"
            opacity={0.34}
          />

          {/* Soft belly patch */}
          <Ellipse cx="70" cy="91" rx="28" ry="18" fill="url(#nemoBelly)" />

          {/* Rosy cheeks */}
          <Ellipse cx="44" cy="73" rx="8.5" ry="5" fill="#FF7A96" opacity={0.68} />
          <Ellipse cx="96" cy="73" rx="8.5" ry="5" fill="#FF7A96" opacity={0.68} />

          {/* Eyebrows for worried or thinking */}
          {isWorried && (
            <>
              <Path d="M44 52 L58 47" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
              <Path d="M96 52 L82 47" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
            </>
          )}

          {/* Eyes */}
          {showHappyArcEyes ? (
            <>
              <Path
                d="M44 63 Q52 53 60 63"
                stroke={ink}
                strokeWidth="4.4"
                strokeLinecap="round"
                fill="none"
              />
              <Path
                d="M80 63 Q88 53 96 63"
                stroke={ink}
                strokeWidth="4.4"
                strokeLinecap="round"
                fill="none"
              />
            </>
          ) : blinking ? (
            <>
              <Path d="M45 63 L59 63" stroke={ink} strokeWidth="4.2" strokeLinecap="round" />
              <Path d="M81 63 L95 63" stroke={ink} strokeWidth="4.2" strokeLinecap="round" />
            </>
          ) : (
            <G>
              {/* Left glossy eye */}
              <Circle
                cx={mood === 'thinking' ? 54 : 52}
                cy={mood === 'thinking' ? 59 : 62}
                r={mood === 'curious' ? 8.2 : 7.5}
                fill={ink}
              />
              <Circle
                cx={mood === 'thinking' ? 51.5 : 49.5}
                cy={mood === 'thinking' ? 56.5 : 59.5}
                r="2.7"
                fill="#FFFFFF"
              />
              <Circle cx={mood === 'thinking' ? 56 : 54} cy="64.5" r="1.2" fill="#FFFFFF" opacity={0.75} />

              {/* Right glossy eye */}
              <Circle
                cx={mood === 'thinking' ? 90 : 88}
                cy={mood === 'thinking' ? 59 : 62}
                r="7.5"
                fill={ink}
              />
              <Circle
                cx={mood === 'thinking' ? 87.5 : 85.5}
                cy={mood === 'thinking' ? 56.5 : 59.5}
                r="2.7"
                fill="#FFFFFF"
              />
              <Circle cx={mood === 'thinking' ? 92 : 90} cy="64.5" r="1.2" fill="#FFFFFF" opacity={0.75} />
            </G>
          )}

          {/* Mouth expressions */}
          {mood === 'talking' ? (
            <Ellipse cx="70" cy="76" rx="7.5" ry="5.5" fill={ink} />
          ) : mood === 'worried' ? (
            <Path
              d="M61 79 Q70 72 79 79"
              stroke={ink}
              strokeWidth="3.8"
              strokeLinecap="round"
              fill="none"
            />
          ) : mood === 'curious' ? (
            <Circle cx="70" cy="76" r="4.2" fill={ink} />
          ) : mood === 'thinking' ? (
            <Path
              d="M62 76 Q70 78 78 74"
              stroke={ink}
              strokeWidth="3.6"
              strokeLinecap="round"
              fill="none"
            />
          ) : mood === 'celebrating' || mood === 'excited' ? (
            <Path
              d="M58 72 Q70 86 82 72 Z"
              fill={ink}
            />
          ) : (
            <Path
              d="M59 73 Q70 84 81 73"
              stroke={ink}
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
          )}

          {/* Tongue accent on happy big smile */}
          {(mood === 'celebrating' || mood === 'excited' || mood === 'talking') && (
            <Ellipse cx="70" cy="78.5" rx="4.5" ry="2.4" fill="#FF7A96" />
          )}

          {/* Worried tiny sweat drop */}
          {isWorried && (
            <Path
              d="M107 40 C107 40 113 48 113 52 C113 55.5 110.3 58 107 58 C103.7 58 101 55.5 101 52 C101 48 107 40 107 40 Z"
              fill="#64B5F6"
            />
          )}

          {/* Thinking floating dots */}
          {mood === 'thinking' && (
            <G>
              <Circle cx="110" cy="36" r="3" fill="#9B82FF" opacity={0.7} />
              <Circle cx="118" cy="27" r="4.2" fill="#9B82FF" opacity={0.85} />
              <Circle cx="126" cy="18" r="5" fill="#FFC947" opacity={0.9} />
            </G>
          )}

          {/* Optional golden coin/star jar held by Nemo */}
          {showJar && (
            <G transform="translate(49, 77)">
              <Rect x="2" y="10" width="38" height="30" rx="10" fill="#FFFDF5" opacity={0.95} stroke="#E9D8A6" strokeWidth="2.2" />
              <Rect x="7" y="4" width="28" height="8" rx="4" fill="#E6A100" />
              {/* Coins inside jar */}
              <Circle cx="14" cy="31" r="6" fill="url(#coinGlow)" />
              <Circle cx="26" cy="31" r="6" fill="url(#coinGlow)" />
              <Circle cx="20" cy="22" r="6.5" fill="url(#coinGlow)" />
              {/* Little star shine on coin */}
              <Path d="M20 18 L21.2 21 L24 22 L21.2 23 L20 26 L18.8 23 L16 22 L18.8 21 Z" fill="#FFFFFF" opacity={0.8} />
              {/* Glass shine */}
              <Path d="M9 14 L9 32" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" opacity={0.85} />
              {/* Tiny hugging nubs */}
              <Ellipse cx="3" cy="24" rx="5.5" ry="4" fill="#0EC3B4" />
              <Ellipse cx="39" cy="24" rx="5.5" ry="4" fill="#0EC3B4" />
            </G>
          )}
        </Svg>
      </Animated.View>

      {showShadow && (
        <Animated.View
          style={{
            marginTop: -size * 0.1,
            width: size * 0.56,
            height: size * 0.08,
            borderRadius: 999,
            backgroundColor: '#00695F',
            opacity: 0.14,
            transform: [{ scaleX: shadowScale }],
          }}
        />
      )}
    </View>
  );
};
