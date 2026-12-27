import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { mediaUrl } from '../../config/env';
import { useTheme } from '../../theme/ThemeProvider';
import { initials } from '../../utils/format';
import { AppText } from './AppText';

export function Avatar({ name, uri, size = 44 }: { name: string; uri?: string | null; size?: number }) {
  const { gradient } = useTheme();
  const style = { width: size, height: size, borderRadius: size / 2 };
  const src = mediaUrl(uri);
  if (src) {
    return <Image source={{ uri: src }} style={style} contentFit="cover" transition={200} accessibilityLabel={`${name}'s profile photo`} />;
  }
  return (
    <View style={[style, styles.clip]} accessibilityLabel={`${name}'s avatar`}>
      <LinearGradient colors={gradient} style={[StyleSheet.absoluteFill, styles.center]}>
        <AppText weight="800" color="#FFFFFF" style={{ fontSize: size * 0.38, lineHeight: size * 0.46 }}>
          {initials(name)}
        </AppText>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
});
