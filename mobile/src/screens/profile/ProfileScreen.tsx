import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import React from 'react';
import { ActionSheetIOS, ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import { AppText, Avatar, Badge, Card, ListGroup, ListRow, Screen, useToast } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useMe, useRemoveAvatar, useUploadAvatar } from '../../hooks/useProfile';
import type { TabScreenProps } from '../../navigation/types';
import { errorMessage } from '../../services/api/client';
import { prepareAvatar } from '../../utils/avatarImage';
import { ACCENTS } from '../../theme/colors';
import { useThemeContext } from '../../theme/ThemeProvider';
import { formatWeight, label } from '../../utils/format';

export function ProfileScreen({ navigation }: TabScreenProps<'ProfileTab'>) {
  const { data: user, refetch, isRefetching } = useMe();
  const { theme, preference, accent } = useThemeContext();
  const { colors } = theme;
  const { signOut } = useAuth();
  const toast = useToast();
  const upload = useUploadAvatar();
  const remove = useRemoveAvatar();
  if (!user) return null;
  const unit = user.preferences.unit;
  const busy = upload.isPending || remove.isPending;

  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    let file;
    try {
      file = await prepareAvatar(asset.uri, asset.width, asset.height);
    } catch {
      toast("Couldn't read that photo. Try a different one.", 'error');
      return;
    }
    upload.mutate(file, { onSuccess: () => toast('Profile photo updated'), onError: (e) => toast(errorMessage(e), 'error') });
  };

  const changePhoto = () => {
    const options = user.avatarUrl ? ['Choose from library', 'Remove photo', 'Cancel'] : ['Choose from library', 'Cancel'];
    ActionSheetIOS.showActionSheetWithOptions(
      { options, cancelButtonIndex: options.length - 1, destructiveButtonIndex: user.avatarUrl ? 1 : undefined },
      (i) => {
        if (i === 0) void pickPhoto();
        if (user.avatarUrl && i === 1) remove.mutate(undefined, { onSuccess: () => toast('Photo removed'), onError: (e) => toast(errorMessage(e), 'error') });
      },
    );
  };

  const confirmLogout = () =>
    Alert.alert('Log out?', 'You can log back in at any time.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => void signOut() },
    ]);

  const facts = [
    { label: 'Age', value: user.age != null ? String(user.age) : '—' },
    { label: 'Height', value: user.heightCm ? `${user.heightCm} cm` : '—' },
    { label: 'BMI', value: user.bmi != null ? String(user.bmi) : '—' },
  ];

  return (
    <Screen title="Profile" refreshing={isRefetching} onRefresh={refetch}>
      <Card style={styles.hero}>
        <Pressable onPress={changePhoto} disabled={busy} accessibilityLabel="Change profile photo" style={styles.avatarWrap}>
          <Avatar name={user.name} uri={user.avatarUrl} size={84} />
          <View style={[styles.cameraBadge, { backgroundColor: theme.colors.primary, borderColor: theme.colors.surface }]}>
            {busy ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="camera-outline" size={15} color="#fff" />}
          </View>
        </Pressable>
        <AppText variant="title2" align="center">
          {user.name}
        </AppText>
        <AppText variant="subhead" color="textSecondary" align="center">
          {user.email}
        </AppText>
        <View style={styles.badges}>
          <Badge label={label(user.fitnessLevel)} tone="primary" />
          <Badge label={label(user.preferredWorkoutType)} tone="accent" />
        </View>
        <View style={[styles.facts, { borderTopColor: theme.colors.border }]}>
          {facts.map((f) => (
            <View key={f.label} style={styles.fact}>
              <AppText variant="headline" weight="800">
                {f.value}
              </AppText>
              <AppText variant="caption" color="textSecondary">
                {f.label}
              </AppText>
            </View>
          ))}
        </View>
      </Card>

      <ListGroup title="Body">
        <ListRow icon="scale-outline" title="Current weight" value={formatWeight(user.currentWeightKg, unit)} />
        <ListRow icon="flag-outline" iconColor={colors.success} title="Target weight" value={formatWeight(user.targetWeightKg, unit)} />
        <ListRow icon="trophy-outline" iconColor={colors.warning} title="Goals" value={user.fitnessGoals.length ? user.fitnessGoals.map(label).join(', ') : 'Not set'} />
      </ListGroup>

      <ListGroup title="Account">
        <ListRow icon="person-outline" title="Edit profile" onPress={() => navigation.navigate('EditProfile')} />
        <ListRow icon="settings-outline" iconColor={colors.accent} title="Units & goals" value={unit.toUpperCase()} onPress={() => navigation.navigate('Preferences')} />
        <ListRow icon="key-outline" iconColor={colors.info} title="Change password" onPress={() => navigation.navigate('ChangePassword')} />
      </ListGroup>

      <ListGroup title="Appearance">
        <ListRow
          icon={theme.dark ? 'moon-outline' : 'sunny-outline'}
          iconColor={colors.purple}
          title="Theme"
          value={`${preference === 'system' ? 'System' : label(preference)} · ${ACCENTS[accent].label}`}
          onPress={() => navigation.navigate('Preferences')}
        />
      </ListGroup>

      <ListGroup>
        <ListRow icon="log-out-outline" title="Log out" destructive onPress={confirmLogout} showChevron={false} />
        <ListRow icon="trash-outline" title="Delete account" destructive onPress={() => navigation.navigate('DeleteAccount')} />
      </ListGroup>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 6, paddingTop: 24 },
  avatarWrap: { marginBottom: 8 },
  cameraBadge: { position: 'absolute', right: -2, bottom: -2, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  badges: { flexDirection: 'row', gap: 6, marginTop: 6 },
  facts: { flexDirection: 'row', alignSelf: 'stretch', marginTop: 16, paddingTop: 16, borderTopWidth: StyleSheet.hairlineWidth },
  fact: { flex: 1, alignItems: 'center', gap: 2 },
});
