import { AvatarConfig } from '../domain/avatar';
import { Profile } from '../storage/profile';
import { supabase } from './supabase';

interface ProfileRow {
  id: string;
  first_name: string;
  avatar: AvatarConfig;
  privacy_accepted_at: string;
  created_at: string;
}

export async function fetchRemoteProfile(uid: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle<ProfileRow>();
  if (error) throw error;
  if (!data) return null;
  return { firstName: data.first_name, avatar: data.avatar, createdAt: data.created_at, privacyAcceptedAt: data.privacy_accepted_at };
}

export async function pushRemoteProfile(uid: string, p: Profile): Promise<void> {
  const { error } = await supabase.from('profiles').upsert({
    id: uid,
    first_name: p.firstName,
    avatar: p.avatar,
    privacy_accepted_at: p.privacyAcceptedAt,
    created_at: p.createdAt,
  });
  if (error) throw error;
}
