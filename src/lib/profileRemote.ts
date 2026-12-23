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
  // Les profils créés avec une ancienne version peuvent ne pas avoir ces dates : sans valeur, le serveur refuserait la ligne.
  const now = new Date().toISOString();
  const { error } = await supabase.from('profiles').upsert({
    id: uid,
    first_name: p.firstName.trim().slice(0, 30),
    avatar: p.avatar,
    privacy_accepted_at: p.privacyAcceptedAt || now,
    created_at: p.createdAt || now,
  });
  if (error) throw error;
}

export async function fetchRemoteSettings(uid: string): Promise<Record<string, unknown> | null> {
  const { data, error } = await supabase.from('profiles').select('settings').eq('id', uid).maybeSingle<{ settings: Record<string, unknown> }>();
  if (error) throw error;
  return data?.settings ?? null;
}

export async function pushRemoteSettings(uid: string, settings: object): Promise<void> {
  const { error } = await supabase.from('profiles').update({ settings }).eq('id', uid);
  if (error) throw error;
}

/** Supprime définitivement le compte et toutes ses données sur le serveur. */
export async function deleteMyAccount(): Promise<void> {
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw error;
}

/**
 * Remet à zéro sur le serveur les points (donc le niveau), les défis et « Ma journée ».
 * Le serveur refuse si une remise à zéro a déjà eu lieu il y a moins de 7 jours.
 */
export async function resetMyProgress(): Promise<string> {
  const { data, error } = await supabase.rpc('reset_my_progress');
  if (error) throw error;
  return String(data);
}
