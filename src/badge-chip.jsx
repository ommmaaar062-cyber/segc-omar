import React, { useEffect, useState } from 'react';
import { badgeById, equippedBadgeFor } from './coins-core.js';
import { supabaseFetchCoinProfiles } from './store.js';
import { Icon } from './icons.jsx';

// Equipped وسام shown beside a student's name/avatar (posts, comments,
// leaderboard, profile). Local ledger wins for accounts on this device;
// other students resolve from cloud profiles (cached, refreshed on coin
// changes). Renders nothing when the student has no equipped badge.
let cache = { at: 0, map: null, promise: null };
function loadCloudBadges(force = false) {
  if (!force && cache.map && Date.now() - cache.at < 60000) return Promise.resolve(cache.map);
  if (!cache.promise) {
    cache.promise = supabaseFetchCoinProfiles()
      .then((map) => { cache = { at: Date.now(), map, promise: null }; return map; })
      .catch(() => { cache.promise = null; return cache.map || {}; });
  }
  return cache.promise;
}

export function EquippedBadge({ username, badgeId, small = false }) {
  const [cloud, setCloud] = useState(cache.map || {});
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    loadCloudBadges().then((m) => { if (alive) setCloud(m); });
    const refresh = () => {
      setTick((x) => x + 1);
      loadCloudBadges(true).then((m) => { if (alive) setCloud(m); });
    };
    window.addEventListener('segc-coins', refresh);
    return () => { alive = false; window.removeEventListener('segc-coins', refresh); };
  }, []);
  void tick;
  const local = username ? equippedBadgeFor(username) : null;
  const cloudBadge = badgeById(cloud[String(username || '').toLowerCase()]?.equippedBadge);
  const badge = badgeById(badgeId) || local || cloudBadge;
  if (!badge) return null;
  return (
    <span className={`equipped-badge badge-${badge.id} ${small ? 'small' : ''}`} title={badge.label}>
      <Icon name={badge.icon} size={small ? 13 : 15} /> {badge.label}
    </span>
  );
}
