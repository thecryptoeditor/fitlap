import { NavigationContext } from '@react-navigation/native';
import { useCallback, useContext, useEffect, useRef } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

/** How far (pt) you scroll in one direction before the tab bar hides or comes back. */
const THRESHOLD = 12;
/** Near the top the tab bar always shows. */
const TOP_ZONE = 24;

/**
 * Hides the tab bar while scrolling down and shows it again when scrolling up or back at the top.
 * Does nothing on screens that aren't tabs (stack screens, modals), so it's safe in shared components.
 */
export function useHideTabBarOnScroll() {
  const navigation = useContext(NavigationContext);
  const isTab = navigation?.getState()?.type === 'tab';
  const hidden = useRef(false);
  const lastY = useRef(0);
  const travel = useRef(0);

  const setHidden = useCallback(
    (hide: boolean) => {
      if (!navigation || hidden.current === hide) return;
      hidden.current = hide;
      navigation.setOptions({ tabBarStyle: { display: hide ? 'none' : 'flex' } });
    },
    [navigation],
  );

  // Always bring the tab bar back when leaving the screen.
  useEffect(() => {
    if (!isTab || !navigation) return;
    return navigation.addListener('blur', () => setHidden(false));
  }, [isTab, navigation, setHidden]);

  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!isTab) return;
      const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
      const y = contentOffset.y;
      const dy = y - lastY.current;
      lastY.current = y;
      if (y <= TOP_ZONE) {
        travel.current = 0;
        setHidden(false);
        return;
      }
      // Ignore the rubber-band bounce past the end of the list.
      if (y + layoutMeasurement.height >= contentSize.height) return;
      // Distance moved in the current direction; resets when the direction flips.
      travel.current = Math.sign(dy) === Math.sign(travel.current) ? travel.current + dy : dy;
      if (travel.current > THRESHOLD) setHidden(true);
      else if (travel.current < -THRESHOLD) setHidden(false);
    },
    [isTab, setHidden],
  );

  return isTab ? onScroll : undefined;
}
