import { useEffect, useState } from 'react';
import { supabase, unwrap } from './supabase.js';
import { SAVED_PLACE_COLUMNS, SAVED_PLACE_TABLE } from './savedPlaces.js';

export function savedPlaceError(error) {
  if (['PGRST205', '42P01'].includes(error?.code)) return 'Run migration 008 to enable Saved Places.';
  if (error?.code === '23505') return 'That saved place name is already in use.';
  return 'Could not update saved places. Please try again.';
}

export default function useSavedRoadPlaces(owner) {
  const [state, setState] = useState(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!owner) return;
    const controller = new AbortController();
    supabase.from(SAVED_PLACE_TABLE).select(SAVED_PLACE_COLUMNS).eq('owner_id', owner)
      .order('kind').order('created_at').abortSignal(controller.signal).then(result => {
        if (!controller.signal.aborted) setState({ owner, revision, places: unwrap(result), error: '' });
      }).catch(error => {
        if (!controller.signal.aborted) setState({ owner, revision, places: [], error: savedPlaceError(error) });
      });
    return () => controller.abort();
  }, [owner, revision]);
  const loaded = !!owner && !!state && state.owner === owner && state.revision === revision;
  return {
    places: loaded ? state.places : [],
    error: loaded ? state.error : '',
    loading: !!owner && !loaded,
    reload: () => setRevision(value => value + 1),
  };
}
