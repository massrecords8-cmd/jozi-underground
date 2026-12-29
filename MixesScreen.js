import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Audio } from 'expo-av';
import * as DocumentPicker from 'expo-document-picker';
import { supabase } from './supabaseClient';

const COLORS = { bg: '#090910', panel: '#151522', panel2: '#1D1B2B', text: '#F5F2FA', muted: '#A8A2B5', green: '#B8FF35', pink: '#FF4FC8', purple: '#9B72FF', line: '#302B40' };
const BUCKET = 'dj-mixes';
const MAX_FILE_BYTES = 250 * 1024 * 1024;
const AUDIO_TYPES = {
  aac: 'audio/aac',
  flac: 'audio/flac',
  m4a: 'audio/mp4',
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
};

function getErrorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

function MixCard({ mix, isPlaying, onPlay }) {
  return <View style={s.card}>
    <Text style={s.mixTitle}>{mix.title}</Text>
    <Text style={s.muted}>DJ {mix.dj_name}</Text>
    <Pressable onPress={onPlay} style={s.secondaryButton}>
      <Text style={s.secondaryButtonText}>{isPlaying ? 'PLAYING' : 'PLAY MIX'}</Text>
    </Pressable>
  </View>;
}

export default function MixesScreen() {
  const [session, setSession] = useState(null);
  const [authMode, setAuthMode] = useState('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [mixes, setMixes] = useState([]);
  const [mixesLoading, setMixesLoading] = useState(false);
  const [mixesError, setMixesError] = useState('');
  const [title, setTitle] = useState('');
  const [djName, setDjName] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');
  const [playingMixId, setPlayingMixId] = useState(null);
  const [playbackError, setPlaybackError] = useState('');
  const soundRef = useRef(null);
  const playbackSequence = useRef(0);

  const loadMixes = useCallback(async () => {
    if (!supabase) {
      setMixesError('Cloud mixes are not configured yet. Add the Supabase URL and public key to the app environment.');
      return;
    }

    setMixesLoading(true);
    setMixesError('');
    try {
      const { data, error } = await supabase
        .from('mixes')
        .select('id, dj_name, title, storage_path, created_at')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const publicMixes = (data || []).map(mix => ({
        ...mix,
        audioUrl: supabase.storage.from(BUCKET).getPublicUrl(mix.storage_path).data.publicUrl,
      }));
      setMixes(publicMixes);
    } catch (error) {
      setMixesError(`Could not load mixes: ${getErrorMessage(error)}`);
    } finally {
      setMixesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) return undefined;

    let active = true;
    supabase.auth.getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setAuthMessage(`Could not restore sign-in: ${error.message}`);
        setSession(data.session);
      })
      .catch(error => {
        if (active) setAuthMessage(`Could not restore sign-in: ${getErrorMessage(error)}`);
      });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    loadMixes();
  }, [loadMixes]);

  useEffect(() => () => {
    playbackSequence.current += 1;
    if (soundRef.current) {
      soundRef.current.unloadAsync().catch(error => console.error('Could not release audio player:', error));
    }
  }, []);

  const playMixAt = useCallback(async (queue, index) => {
    const sequence = playbackSequence.current + 1;
    playbackSequence.current = sequence;
    setPlaybackError('');

    const previousSound = soundRef.current;
    soundRef.current = null;
    const mix = queue[index];

    try {
      if (previousSound) await previousSound.unloadAsync();
      if (sequence !== playbackSequence.current) return;
      if (!mix) {
        setPlayingMixId(null);
        return;
      }

      const { sound } = await Audio.Sound.createAsync({ uri: mix.audioUrl }, { shouldPlay: true });
      if (sequence !== playbackSequence.current) {
        await sound.unloadAsync();
        return;
      }

      soundRef.current = sound;
      setPlayingMixId(mix.id);
      sound.setOnPlaybackStatusUpdate(status => {
        if (!status.isLoaded) {
          if (status.error) setPlaybackError(`Playback failed: ${status.error}`);
          return;
        }

        if (status.didJustFinish) {
          if (index + 1 < queue.length) {
            playMixAt(queue, index + 1);
          } else {
            soundRef.current = null;
            setPlayingMixId(null);
            sound.unloadAsync().catch(error => setPlaybackError(`Could not release audio player: ${getErrorMessage(error)}`));
          }
        }
      });
    } catch (error) {
      setPlayingMixId(null);
      setPlaybackError(`Could not play mix: ${getErrorMessage(error)}`);
    }
  }, []);

  const stopPlayback = async () => {
    playbackSequence.current += 1;
    const sound = soundRef.current;
    soundRef.current = null;
    setPlayingMixId(null);
    if (!sound) return;

    try {
      await sound.stopAsync();
      await sound.unloadAsync();
    } catch (error) {
      setPlaybackError(`Could not stop playback: ${getErrorMessage(error)}`);
    }
  };

  const submitAuth = async () => {
    if (!supabase) return;
    setAuthBusy(true);
    setAuthMessage('');
    try {
      const result = authMode === 'signUp'
        ? await supabase.auth.signUp({ email: email.trim(), password })
        : await supabase.auth.signInWithPassword({ email: email.trim(), password });

      if (result.error) throw result.error;
      if (authMode === 'signUp' && !result.data.session) {
        setAuthMessage('Check your email to confirm your DJ account, then sign in.');
      } else {
        setAuthMessage('Signed in successfully.');
      }
      setPassword('');
    } catch (error) {
      setAuthMessage(`Sign-in failed: ${getErrorMessage(error)}`);
    } finally {
      setAuthBusy(false);
    }
  };

  const signOut = async () => {
    if (!supabase) return;
    try {
      const { error } = await supabase.auth.signOut();
      if (error) setAuthMessage(`Could not sign out: ${error.message}`);
      else setAuthMessage('');
    } catch (error) {
      setAuthMessage(`Could not sign out: ${getErrorMessage(error)}`);
    }
  };

  const chooseMixFile = async () => {
    setUploadMessage('');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled) return;

      const file = result.assets[0];
      const extension = file.name.split('.').pop()?.toLowerCase();
      if (!extension || !AUDIO_TYPES[extension]) {
        setUploadMessage('Choose an MP3, M4A, AAC, WAV, OGG, or FLAC audio file.');
        return;
      }
      if (file.size && file.size > MAX_FILE_BYTES) {
        setUploadMessage('Mixes must be 250 MB or smaller.');
        return;
      }
      setSelectedFile({ ...file, extension, contentType: AUDIO_TYPES[extension] });
    } catch (error) {
      setUploadMessage(`Could not select the mix: ${getErrorMessage(error)}`);
    }
  };

  const uploadMix = async () => {
    if (!supabase || !session) return;
    if (!selectedFile) return setUploadMessage('Choose an audio file first.');
    if (!title.trim() || !djName.trim()) return setUploadMessage('Enter the mix title and DJ name.');
    if (!rightsConfirmed) return setUploadMessage('Confirm that you have permission to share this mix.');

    setUploadBusy(true);
    setUploadMessage('');
    let storagePath;
    try {
      const response = await fetch(selectedFile.uri);
      const fileBody = await response.blob();
      if (!fileBody.size) throw new Error('The selected audio file is empty or could not be read.');

      storagePath = `${session.user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${selectedFile.extension}`;
      const { error: storageError } = await supabase.storage
        .from(BUCKET)
        .upload(storagePath, fileBody, { contentType: selectedFile.contentType, upsert: false });
      if (storageError) throw storageError;

      const { error: rowError } = await supabase.from('mixes').insert({
        owner_id: session.user.id,
        dj_name: djName.trim(),
        title: title.trim(),
        storage_path: storagePath,
      });
      if (rowError) {
        const { error: cleanupError } = await supabase.storage.from(BUCKET).remove([storagePath]);
        if (cleanupError) {
          throw new Error(`Could not save mix details (${rowError.message}); uploaded-file cleanup also failed (${cleanupError.message}).`);
        }
        throw rowError;
      }

      setTitle('');
      setDjName('');
      setSelectedFile(null);
      setRightsConfirmed(false);
      setUploadMessage('Mix uploaded and added to the public playlist.');
      await loadMixes();
    } catch (error) {
      setUploadMessage(`Upload failed: ${getErrorMessage(error)}`);
    } finally {
      setUploadBusy(false);
    }
  };

  return <ScrollView contentContainerStyle={s.content}>
    <View style={s.hero}>
      <Text style={s.eyebrow}>JOZI MIX ARCHIVE</Text>
      <Text style={s.title}>Mixes on{'\n'}<Text style={s.titleAccent}>repeat.</Text></Text>
      <Text style={s.body}>Tap play once and the playlist moves automatically from one mix to the next.</Text>
      <Text style={s.autoplayNote}>Playback starts after a tap because phones and browsers block sound autoplay on launch.</Text>
      <Pressable disabled={!mixes.length} onPress={() => playMixAt(mixes, 0)} style={[s.primaryButton, !mixes.length && s.buttonDisabled]}>
        <Text style={s.primaryButtonText}>PLAY ALL MIXES</Text>
      </Pressable>
      {!!playingMixId && <Pressable onPress={stopPlayback} style={s.stopButton}><Text style={s.stopButtonText}>STOP PLAYLIST</Text></Pressable>}
      {!!playbackError && <Text style={s.error}>{playbackError}</Text>}
    </View>

    {!supabase
      ? <View style={s.card}><Text style={s.cardTitle}>CLOUD UPLOADS NEED SETUP</Text><Text style={s.body}>Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY, then apply the Supabase migration to enable DJ accounts, uploads, and shared playback.</Text></View>
      : session
        ? <View style={s.card}>
          <View style={s.sectionRow}><Text style={s.cardTitle}>UPLOAD A MIX</Text><Pressable onPress={signOut}><Text style={s.linkText}>SIGN OUT</Text></Pressable></View>
          <TextInput value={djName} onChangeText={setDjName} placeholder="DJ name" placeholderTextColor={COLORS.muted} style={s.field} maxLength={80}/>
          <TextInput value={title} onChangeText={setTitle} placeholder="Mix title" placeholderTextColor={COLORS.muted} style={s.field} maxLength={120}/>
          <Pressable onPress={chooseMixFile} style={s.secondaryButton}><Text style={s.secondaryButtonText}>{selectedFile ? selectedFile.name : 'CHOOSE AUDIO FILE'}</Text></Pressable>
          <Text style={s.muted}>MP3, M4A, AAC, WAV, OGG, FLAC · up to 250 MB</Text>
          <Pressable onPress={() => setRightsConfirmed(!rightsConfirmed)} style={s.rightsRow}>
            <View style={[s.checkbox, rightsConfirmed && s.checkboxChecked]}><Text style={s.checkmark}>{rightsConfirmed ? '✓' : ''}</Text></View>
            <Text style={s.rightsText}>I own or have permission to share this mix.</Text>
          </Pressable>
          <Pressable disabled={uploadBusy} onPress={uploadMix} style={[s.primaryButton, uploadBusy && s.buttonDisabled]}>
            {uploadBusy ? <ActivityIndicator color={COLORS.bg}/> : <Text style={s.primaryButtonText}>UPLOAD MIX</Text>}
          </Pressable>
          {!!uploadMessage && <Text style={uploadMessage.startsWith('Upload failed') ? s.error : s.message}>{uploadMessage}</Text>}
        </View>
        : <View style={s.card}>
          <Text style={s.cardTitle}>{authMode === 'signUp' ? 'CREATE DJ ACCOUNT' : 'DJ SIGN IN'}</Text>
          <TextInput value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor={COLORS.muted} style={s.field} autoCapitalize="none" keyboardType="email-address"/>
          <TextInput value={password} onChangeText={setPassword} placeholder="Password" placeholderTextColor={COLORS.muted} style={s.field} secureTextEntry/>
          <Pressable disabled={authBusy || !email.trim() || !password} onPress={submitAuth} style={[s.primaryButton, (authBusy || !email.trim() || !password) && s.buttonDisabled]}>
            {authBusy ? <ActivityIndicator color={COLORS.bg}/> : <Text style={s.primaryButtonText}>{authMode === 'signUp' ? 'CREATE ACCOUNT' : 'SIGN IN'}</Text>}
          </Pressable>
          <Pressable onPress={() => { setAuthMode(authMode === 'signUp' ? 'signIn' : 'signUp'); setAuthMessage(''); }}>
            <Text style={s.linkText}>{authMode === 'signUp' ? 'ALREADY HAVE AN ACCOUNT? SIGN IN' : 'NEW DJ? CREATE AN ACCOUNT'}</Text>
          </Pressable>
          {!!authMessage && <Text style={s.message}>{authMessage}</Text>}
        </View>}

    <View style={s.sectionRow}>
      <Text style={s.cardTitle}>PUBLIC MIX PLAYLIST</Text>
      <Pressable onPress={loadMixes}><Text style={s.linkText}>REFRESH</Text></Pressable>
    </View>
    {mixesLoading && <ActivityIndicator color={COLORS.green} style={s.loader}/>}
    {!!mixesError && <Text style={s.error}>{mixesError}</Text>}
    {!mixesLoading && !mixesError && mixes.length === 0 && <View style={s.card}><Text style={s.body}>No mixes have been uploaded yet. Sign in as a DJ to add the first one.</Text></View>}
    {mixes.map((mix, index) => <MixCard key={mix.id} mix={mix} isPlaying={mix.id === playingMixId} onPlay={() => playMixAt(mixes, index)}/>)}
  </ScrollView>;
}

const s = StyleSheet.create({
  content: { padding: 18, paddingBottom: 40, backgroundColor: COLORS.bg, flexGrow: 1 },
  hero: { paddingVertical: 18, marginBottom: 12 },
  eyebrow: { color: COLORS.pink, fontSize: 9, fontWeight: '900', letterSpacing: 1.8 },
  title: { color: COLORS.text, fontSize: 39, fontWeight: '900', lineHeight: 42, marginTop: 12 },
  titleAccent: { color: COLORS.green },
  body: { color: COLORS.muted, fontSize: 13, lineHeight: 20, marginTop: 12 },
  autoplayNote: { color: COLORS.purple, fontSize: 11, lineHeight: 17, marginTop: 8 },
  primaryButton: { backgroundColor: COLORS.green, borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 15 },
  primaryButtonText: { color: COLORS.bg, fontWeight: '900', fontSize: 11, letterSpacing: 1 },
  buttonDisabled: { opacity: 0.45 },
  stopButton: { borderWidth: 1, borderColor: COLORS.pink, borderRadius: 10, padding: 13, alignItems: 'center', marginTop: 9 },
  stopButtonText: { color: COLORS.pink, fontWeight: '900', fontSize: 10, letterSpacing: 1 },
  card: { backgroundColor: COLORS.panel, borderColor: COLORS.line, borderWidth: 1, borderRadius: 16, padding: 15, marginBottom: 12 },
  cardTitle: { color: COLORS.text, fontSize: 12, fontWeight: '900', letterSpacing: 1.3 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 7, marginBottom: 12 },
  field: { backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.line, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 13, color: COLORS.text, fontSize: 13, marginTop: 12 },
  secondaryButton: { alignSelf: 'flex-start', borderWidth: 1, borderColor: COLORS.purple, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 11, marginTop: 13, maxWidth: '100%' },
  secondaryButtonText: { color: COLORS.purple, fontSize: 10, fontWeight: '900', letterSpacing: 0.7 },
  muted: { color: COLORS.muted, fontSize: 11, marginTop: 8 },
  rightsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 15 },
  checkbox: { width: 22, height: 22, borderWidth: 1, borderColor: COLORS.muted, borderRadius: 5, marginRight: 9, alignItems: 'center', justifyContent: 'center' },
  checkboxChecked: { backgroundColor: COLORS.green, borderColor: COLORS.green },
  checkmark: { color: COLORS.bg, fontWeight: '900' },
  rightsText: { color: COLORS.muted, fontSize: 11, flex: 1 },
  linkText: { color: COLORS.green, fontSize: 9, fontWeight: '900', letterSpacing: 0.8, marginTop: 14 },
  message: { color: COLORS.green, fontSize: 12, lineHeight: 18, marginTop: 12 },
  error: { color: COLORS.pink, fontSize: 12, lineHeight: 18, marginTop: 10 },
  loader: { margin: 20 },
  mixTitle: { color: COLORS.text, fontSize: 15, fontWeight: '800' },
});
