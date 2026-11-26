import { deepEqualsArray } from "../helpers/misc";
import { UnboundedZone, Zone } from "../types";


export function recomputeZones<T extends UnboundedZone | Zone>(
  zones: T[],
  zonesToRemove: (UnboundedZone | Zone)[] = []
): T[] {
  if (zones.length <= 1 && zonesToRemove.length === 0) {
    return zones;
  }
  const profilesStartingPosition: number[] = [0];
  const profiles = new Map<number, number[]>([[0, []]]);

  modifyProfiles(profilesStartingPosition, profiles, zones, false);
  modifyProfiles(profilesStartingPosition, profiles, zonesToRemove, true);
  return constructZonesFromProfiles<T>(profilesStartingPosition, profiles);
}

export function modifyProfiles<T extends Zone | UnboundedZone>(
  profilesStartingPosition: number[],
  profiles: Map<number, number[]>,
  zones: T[],
  toRemove: boolean = false
) {
  for (const zone of zones) {
    const leftValue = zone.left;
    const rightValue = zone.right === undefined ? undefined : zone.right + 1;

    const leftIndex = findIndexAndCreateProfile(
      profilesStartingPosition,
      profiles,
      leftValue,
      true,
      0
    );
    const rightIndex = findIndexAndCreateProfile(
      profilesStartingPosition,
      profiles,
      rightValue,
      false,
      leftIndex
    );

    for (let i = leftIndex; i <= rightIndex; i++) {
      const profile = profiles.get(profilesStartingPosition[i])!;
      modifyProfile(profile, zone, toRemove);
    }

    removeContiguousProfiles(profilesStartingPosition, profiles, leftIndex, rightIndex);
  }
}

export function profilesContainsZone(
  profilesStartingPosition: number[],
  profiles: Map<number, number[]>,
  zone: Zone | UnboundedZone
): boolean {
  const leftValue = zone.left;
  const rightValue = zone.right;
  const leftIndex = binaryPredecessorSearch(profilesStartingPosition, leftValue, 0);
  const rightIndex =
    rightValue === undefined
      ? profilesStartingPosition.length - 1
      : binaryPredecessorSearch(profilesStartingPosition, rightValue, leftIndex);
  const topValue = zone.top;
  const bottomValue = zone.bottom === undefined ? undefined : zone.bottom + 1;
  for (let i = leftIndex; i <= rightIndex; i++) {
    const profile = profiles.get(profilesStartingPosition[i])!;
    const topPredIndex = binaryPredecessorSearch(profile, topValue, 0);
    if (topPredIndex === -1 || topPredIndex % 2 !== 0) {
      return false;
    }
    const bottomSuccIndex =
      bottomValue === undefined ? profile.length : binarySuccessorSearch(profile, bottomValue, 0);
    if (topPredIndex + 1 !== bottomSuccIndex) {
      return false;
    }
  }
  return true;
}

export function findIndexAndCreateProfile(
  profilesStartingPosition: number[],
  profiles: Map<number, number[]>,
  value: number | undefined,
  searchLeft: boolean,
  startIndex: number
) {
  if (value === undefined) {
    return profilesStartingPosition.length - 1;
  }
  const predecessorIndex = binaryPredecessorSearch(profilesStartingPosition, value, startIndex);
  if (value !== profilesStartingPosition[predecessorIndex]) {
    profilesStartingPosition.splice(predecessorIndex + 1, 0, value);
    profiles.set(value, [...profiles.get(profilesStartingPosition[predecessorIndex])!]);
    return searchLeft ? predecessorIndex + 1 : predecessorIndex;
  }
  return searchLeft ? predecessorIndex : predecessorIndex - 1;
}


function modifyProfile(
  profile: number[],
  zone: UnboundedZone,
  toRemove: boolean = false
): undefined {
  const topValue = zone.top;
  const bottomValue = zone.bottom === undefined ? undefined : zone.bottom + 1;
  const newPoints: number[] = [];
  const topPredIndex = binaryPredecessorSearch(profile, topValue, 0, false);
  if ((topPredIndex % 2 !== 0 && !toRemove) || (topPredIndex % 2 === 0 && toRemove)) {
    newPoints.push(topValue);
  }

  if (bottomValue === undefined) {
    profile.splice(topPredIndex + 1);
    profile.push(...newPoints);
    return;
  }

  const bottomSuccIndex = binarySuccessorSearch(profile, bottomValue, 0, false);
  if ((bottomSuccIndex % 2 === 0 && !toRemove) || (bottomSuccIndex % 2 !== 0 && toRemove)) {
    newPoints.push(bottomValue);
  }

  const toDelete = bottomSuccIndex - topPredIndex - 1;
  const toInsert = newPoints.length;
  const start = topPredIndex + 1;
  if (start === profile.length - 1 && toDelete === 1 && toInsert === 1) {
    profile[start] = newPoints[0] ?? newPoints[1];
  } else {
    profile.splice(start, toDelete, ...newPoints);
  }
}

function removeContiguousProfiles(
  profilesStartingPosition: number[],
  profiles: Map<number, number[]>,
  leftIndex: number,
  rightIndex: number
) {
  const start = leftIndex - 1 === -1 ? 0 : leftIndex - 1;
  const end = rightIndex === profilesStartingPosition.length - 1 ? rightIndex : rightIndex + 1;
  for (let i = end; i > start; i--) {
    if (
      deepEqualsArray(
        profiles.get(profilesStartingPosition[i])!,
        profiles.get(profilesStartingPosition[i - 1])!
      )
    ) {
      profiles.delete(profilesStartingPosition[i]);
      profilesStartingPosition.splice(i, 1);
    }
  }
}

export function constructZonesFromProfiles<T extends UnboundedZone | Zone>(
  profilesStartingPosition: number[],
  profiles: Map<number, number[]>
): T[] {
  const mergedZone: T[] = [];
  let pendingZones: T[] = [];
  for (let colIndex = 0; colIndex < profilesStartingPosition.length; colIndex++) {
    const left = profilesStartingPosition[colIndex];
    const profile = profiles.get(left);
    if (!profile || profile.length === 0) {
      mergedZone.push(...pendingZones);
      pendingZones = [];
      continue;
    }

    let right = profilesStartingPosition[colIndex + 1];
    if (right !== undefined) {
      right--;
    }

    const nextPendingZones: T[] = [];
    for (let i = 0; i < profile.length; i += 2) {
      const top = profile[i];
      let bottom = profile[i + 1];
      if (bottom !== undefined) {
        bottom--;
      }
      const profileZone: UnboundedZone = {
        top,
        left,
        bottom,
        right,
      };
      if ((bottom === undefined && top !== 0) || (right === undefined && left !== 0)) {
        profileZone.hasHeader = true;
      }

      let findCorrespondingZone = false;
      for (let j = pendingZones.length - 1; j >= 0; j--) {
        const pendingZone = pendingZones[j];
        if (pendingZone.top === profileZone.top && pendingZone.bottom === profileZone.bottom) {
          pendingZone.right = profileZone.right;
          pendingZones.splice(j, 1);
          nextPendingZones.push(pendingZone);
          findCorrespondingZone = true;
          break;
        }
      }
      if (!findCorrespondingZone) {
        nextPendingZones.push(profileZone as T);
      }
    }

    mergedZone.push(...pendingZones);
    pendingZones = nextPendingZones;
  }
  mergedZone.push(...pendingZones);
  return mergedZone as T[];
}

function binaryPredecessorSearch(arr: number[], val: number, start = 0, matchEqual = true) {
  let end = arr.length - 1;
  let result = -1;

  while (start <= end) {
    const mid = start + ((end - start) >> 1);
    if (arr[mid] === val && matchEqual) {
      return mid;
    } else if (arr[mid] < val) {
      result = mid;
      start = mid + 1;
    } else {
      end = mid - 1;
    }
  }

  return result;
}

function binarySuccessorSearch(arr: number[], val: number, start = 0, matchEqual = true) {
  let end = arr.length - 1;
  let result = arr.length;
  while (start <= end) {
    const mid = start + ((end - start) >> 1);
    if (arr[mid] === val && matchEqual) {
      return mid;
    } else if (arr[mid] > val) {
      result = mid;
      end = mid - 1;
    } else {
      start = mid + 1;
    }
  }
  return result;
}
