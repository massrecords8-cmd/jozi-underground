import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { supabase } from './supabaseClient';

const COLORS = { bg: '#090910', panel: '#151522', text: '#F5F2FA', muted: '#A8A2B5', green: '#B8FF35', pink: '#FF4FC8', line: '#302B40' };
const emptyForm = { title: '', date: '', time: '', venue: '', area: '', organizer: '', description: '', ticketUrl: '' };
const inputFields = [
  ['title', 'Event name'],
  ['date', 'Date (YYYY-MM-DD)'],
  ['time', 'Start time (HH:MM, optional)'],
  ['venue', 'Venue'],
  ['area', 'Area / suburb'],
  ['organizer', 'Organiser name'],
  ['description', 'Event details (optional)'],
  ['ticketUrl', 'Ticket / event link (optional)'],
];

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function formatDate(value) {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('en-ZA', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function johannesburgToday() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Johannesburg',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const part = type => parts.find(item => item.type === type).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function EventCard({ event }) {
  return <View style={s.card}>
    <Text style={s.eventDate}>{formatDate(event.event_date)}{event.event_time ? ` · ${event.event_time.slice(0, 5)}` : ''}</Text>
    <Text style={s.eventTitle}>{event.title}</Text>
    <Text style={s.eventPlace}>{event.venue} · {event.area}</Text>
    {!!event.description && <Text style={s.description}>{event.description}</Text>}
    <Text style={s.organizer}>Posted by {event.organizer_name}</Text>
    {!!event.ticket_url && <Pressable onPress={() => Linking.openURL(event.ticket_url)} style={s.link}>
      <Text style={s.linkText}>TICKETS / EVENT INFO ↗</Text>
    </Pressable>}
  </View>;
}

export default function EventsScreen() {
  const [form, setForm] = useState(emptyForm);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadEvents = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setError('');
    const today = johannesburgToday();
    const { data, error: fetchError } = await supabase
      .from('events')
      .select('id, title, description, event_date, event_time, venue, area, organizer_name, ticket_url')
      .gte('event_date', today)
      .order('event_date', { ascending: true })
      .order('event_time', { ascending: true });
    if (fetchError) setError(`Could not load events: ${fetchError.message}`);
    else setEvents(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { loadEvents(); }, [loadEvents]);

  const updateField = (field, value) => {
    setForm(current => ({ ...current, [field]: value }));
    setMessage('');
    setError('');
  };

  const submitEvent = async () => {
    if (!supabase) return;
    const requiredFields = ['title', 'date', 'venue', 'area', 'organizer'];
    if (requiredFields.some(field => !form[field].trim())) {
      setError('Please enter the event name, date, venue, area and organiser.');
      return;
    }
    if (!isValidDate(form.date.trim())) {
      setError('Enter a real date in YYYY-MM-DD format.');
      return;
    }
    const time = form.time.trim();
    if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      setError('Enter the start time in 24-hour HH:MM format.');
      return;
    }
    const ticketUrl = form.ticketUrl.trim();
    if (ticketUrl && !/^https?:\/\/\S+$/i.test(ticketUrl)) {
      setError('The ticket / event link must start with http:// or https://.');
      return;
    }

    setSaving(true);
    setError('');
    setMessage('');
    const { data, error: insertError } = await supabase
      .from('events')
      .insert({
        title: form.title.trim(),
        description: form.description.trim() || null,
        event_date: form.date.trim(),
        event_time: time || null,
        venue: form.venue.trim(),
        area: form.area.trim(),
        organizer_name: form.organizer.trim(),
        ticket_url: ticketUrl || null,
      })
      .select('id, title, description, event_date, event_time, venue, area, organizer_name, ticket_url')
      .single();
    if (insertError) {
      setError(`Could not submit event: ${insertError.message}`);
    } else {
      setEvents(current => [...current, data].sort((a, b) => `${a.event_date} ${a.event_time || ''}`.localeCompare(`${b.event_date} ${b.event_time || ''}`)));
      setForm(emptyForm);
      setMessage('Event added and now visible to everyone.');
    }
    setSaving(false);
  };

  const today = johannesburgToday();
  return <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <View style={s.hero}>
      <Text style={s.eyebrow}>WHERE THE CITY COMES ALIVE</Text>
      <Text style={s.heroTitle}>Upcoming{'\n'}<Text style={{ color: COLORS.pink }}>sessions.</Text></Text>
      <Text style={s.heroBody}>Find local parties, listening sessions and underground gatherings — or share your own.</Text>
    </View>

    <View style={s.card}>
      <Text style={s.sectionTitle}>ADD YOUR EVENT</Text>
      <Text style={s.hint}>Public submissions appear immediately. Only post event information you’re happy to share publicly.</Text>
      {inputFields.map(([field, placeholder]) => <TextInput
        key={field}
        value={form[field]}
        onChangeText={value => updateField(field, value)}
        placeholder={placeholder}
        placeholderTextColor={COLORS.muted}
        style={[s.field, field === 'description' && s.multiline]}
        multiline={field === 'description'}
        autoCapitalize={field === 'ticketUrl' ? 'none' : 'sentences'}
        keyboardType={field === 'ticketUrl' ? 'url' : field === 'date' || field === 'time' ? 'numbers-and-punctuation' : 'default'}
        maxLength={field === 'description' ? 1000 : field === 'ticketUrl' ? 500 : 120}
      />)}
      <Pressable onPress={submitEvent} disabled={!supabase || saving} style={[s.submit, (!supabase || saving) && s.disabled]}>
        {saving ? <ActivityIndicator color="#10100D"/> : <Text style={s.submitText}>PUBLISH EVENT</Text>}
      </Pressable>
      {!supabase && <Text style={s.error}>Event sharing needs Supabase configuration. Add the project URL and anon key, then run the events migration described in the README.</Text>}
      {!!message && <Text style={s.success}>{message}</Text>}
      {!!error && <Text style={s.error}>{error}</Text>}
    </View>

    <View style={s.listHeader}>
      <Text style={s.sectionTitle}>UPCOMING EVENTS</Text>
      <Pressable onPress={loadEvents} disabled={!supabase || loading}><Text style={s.refresh}>REFRESH</Text></Pressable>
    </View>
    {loading && <ActivityIndicator color={COLORS.green} style={{ marginVertical: 18 }}/>}
    {!!error && !events.length && <Text style={s.empty}>{error}</Text>}
    {supabase && !loading && events.filter(event => event.event_date >= today).length === 0 && <Text style={s.empty}>No upcoming events yet. Be the first to add one.</Text>}
    {events.filter(event => event.event_date >= today).map(event => <EventCard key={event.id} event={event}/>)}
  </ScrollView>;
}

const s = StyleSheet.create({
  content: { padding: 18, paddingBottom: 40 },
  hero: { paddingVertical: 18, marginBottom: 12 },
  eyebrow: { color: COLORS.pink, fontSize: 9, fontWeight: '900', letterSpacing: 1.8 },
  heroTitle: { color: COLORS.text, fontSize: 39, fontWeight: '900', lineHeight: 42, marginTop: 12 },
  heroBody: { color: COLORS.muted, fontSize: 13, lineHeight: 20, marginTop: 12, maxWidth: 320 },
  card: { backgroundColor: COLORS.panel, borderColor: COLORS.line, borderWidth: 1, borderRadius: 16, padding: 15, marginBottom: 12 },
  sectionTitle: { color: COLORS.text, fontSize: 12, fontWeight: '900', letterSpacing: 1.3 },
  hint: { color: COLORS.muted, fontSize: 11, lineHeight: 17, marginTop: 9 },
  field: { backgroundColor: COLORS.bg, borderWidth: 1, borderColor: COLORS.line, borderRadius: 10, paddingHorizontal: 13, paddingVertical: 13, color: COLORS.text, fontSize: 13, marginTop: 12 },
  multiline: { minHeight: 88, textAlignVertical: 'top' },
  submit: { backgroundColor: COLORS.green, borderRadius: 10, padding: 15, alignItems: 'center', marginTop: 15, minHeight: 48, justifyContent: 'center' },
  disabled: { opacity: 0.55 },
  submitText: { color: '#10100D', fontWeight: '900', fontSize: 11, letterSpacing: 1 },
  success: { color: COLORS.green, fontSize: 12, lineHeight: 18, marginTop: 12 },
  error: { color: COLORS.pink, fontSize: 12, lineHeight: 18, marginTop: 12 },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 15, marginBottom: 12 },
  refresh: { color: COLORS.green, fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  empty: { color: COLORS.muted, fontSize: 12, lineHeight: 19, marginVertical: 10 },
  eventDate: { color: COLORS.green, fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  eventTitle: { color: COLORS.text, fontSize: 18, fontWeight: '900', marginTop: 8 },
  eventPlace: { color: COLORS.muted, fontSize: 12, marginTop: 5 },
  description: { color: '#C4BDCF', fontSize: 12, lineHeight: 18, marginTop: 12 },
  organizer: { color: COLORS.muted, fontSize: 10, marginTop: 12 },
  link: { alignSelf: 'flex-start', marginTop: 9, paddingVertical: 5 },
  linkText: { color: COLORS.green, fontSize: 10, fontWeight: '900', letterSpacing: 0.7 },
});
