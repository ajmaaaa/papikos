import { useMemo } from 'react';
import { useApp } from '../../context/AppContext';

export default function useListingFacilities() {
  const { kostList } = useApp();
  return useMemo(() => {
    const facilities = new Map();
    const add = value => {
      const label = value.trim();
      const key = label.toLowerCase();
      if (key && !facilities.has(key)) facilities.set(key, label);
    };
    for (const kos of kostList) {
      if (kos.status !== 'verified' || !kos.roomTypes.length) continue;
      kos.generalFacilities.forEach(add);
      for (const room of kos.roomTypes) room.facilities.forEach(add);
    }
    return [...facilities.values()].sort((a, b) => a.localeCompare(b, 'id'));
  }, [kostList]);
}
