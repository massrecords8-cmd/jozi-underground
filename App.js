import React, { useMemo, useState } from 'react';
import { SafeAreaView, View, Text, TextInput, ScrollView, Pressable, StyleSheet, Linking, StatusBar } from 'react-native';
import MixesScreen from './MixesScreen';

const COLORS = { bg: '#090910', panel: '#151522', panel2: '#1D1B2B', text: '#F5F2FA', muted: '#A8A2B5', green: '#B8FF35', pink: '#FF4FC8', purple: '#9B72FF', line: '#302B40' };
const artists = [
  { rank: 1, name: 'Kid Fonque', genres: ['Deep House', 'Soulful House'], bio: 'Johannesburg DJ, broadcaster, and founder of Stay True Sounds.' },
  { rank: 2, name: 'DJ Kenzhero', genres: ['Hip-hop', 'House'], bio: 'Johannesburg selector known for eclectic, genre-crossing sets.' },
  { rank: 3, name: 'FKA Mash', genres: ['Afro House', 'Electronic'], bio: 'South African DJ and producer exploring African-rooted electronic music.' },
  { rank: 4, name: 'Lelowhatsgood', genres: ['Electronic', 'Techno'], bio: 'Johannesburg DJ and producer connected to the city’s alternative club scene.' },
  { rank: 5, name: 'Vinny da Vinci', genres: ['House', 'Deep House'], bio: 'Veteran South African house DJ and one of the scene’s pioneering selectors.' },
  { rank: 6, name: 'China Charmeleon', genres: ['Deep House', 'Afro House'], bio: 'South African DJ and producer in the deep and soulful house scene.' },
  { rank: 7, name: 'Dirty King', genres: [], bio: 'Johannesburg DJ. Genre details to be confirmed.', soundcloud: 'https://soundcloud.com/dirty-king' },
  { rank: 8, name: 'Gaba Cannal', genres: ['Amapiano', 'Soulful House'], bio: 'Soweto-born DJ and producer blending amapiano with soulful house.' },
  { rank: 9, name: 'DJ Stokie', genres: ['Amapiano', 'House'], bio: 'Soweto DJ and producer associated with the amapiano and soulful-house scene.' },
  { rank: 10, name: 'Mdu aka TRP', genres: ['Amapiano', 'House'], bio: 'South African DJ and producer known for foundational amapiano sounds.' },
];
const genres = ['All', 'Amapiano', 'House', 'Deep House', 'Soulful House', 'Afro House', 'Electronic', 'Techno', 'Hip-hop'];

function ArtistCard({ artist }) {
  return <View style={s.card}>
    <View style={s.artistTop}><View style={s.avatar}><Text style={s.avatarText}>{artist.name.slice(0,1)}</Text></View><View style={{flex:1}}><Text style={s.artistName}>{artist.name}</Text><Text style={s.muted}>Johannesburg scene</Text></View><View style={s.rankBadge}><Text style={s.rankText}>{String(artist.rank).padStart(2, '0')}</Text></View></View>
    <Text style={s.bio}>{artist.bio}</Text>
    <View style={s.tags}>{artist.genres.map(g => <Text key={g} style={s.tag}>{g}</Text>)}</View>
    <Pressable onPress={() => Linking.openURL(artist.soundcloud || `https://soundcloud.com/search?q=${encodeURIComponent(artist.name)}`)} style={s.linkBtn}><Text style={s.linkText}>{artist.soundcloud ? 'SOUNDCLOUD PROFILE' : 'FIND MIXES'} ↗</Text></Pressable>
  </View>;
}

export default function App() {
  const [tab, setTab] = useState('Artists');
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('All');
  const [name, setName] = useState('');
  const [area, setArea] = useState('');
  const [style, setStyle] = useState('');
  const [message, setMessage] = useState('');
  const filtered = useMemo(() => artists.filter(a => (genre === 'All' || a.genres.includes(genre)) && (a.name+a.area+a.genres.join(' ')).toLowerCase().includes(query.toLowerCase())), [genre, query]);
  const submit = () => { if (!name.trim() || !area.trim() || !style.trim()) { setMessage('Please complete your artist name, area and genre.'); return; } setMessage('Thanks! Your demo submission is ready. Online submission and admin approval will be connected in the next setup stage.'); setName(''); setArea(''); setStyle(''); };
  return <SafeAreaView style={s.safe}><StatusBar barStyle="light-content" backgroundColor={COLORS.bg}/>
    <View style={s.header}><View><Text style={s.kicker}>JOHANNESBURG • SOUTH AFRICA</Text><Text style={s.logo}>JOZI <Text style={{color:COLORS.green}}>UNDERGROUND</Text></Text><Text style={s.subtitle}>The city beneath the surface.</Text></View><View style={s.headerMark}><Text style={{fontSize:22}}>♫</Text></View></View>
    <View style={s.nav}>{['Artists','Mixes','Events','Join'].map(t => <Pressable key={t} onPress={()=>setTab(t)} style={[s.navItem,tab===t&&s.navActive]}><Text style={[s.navText,tab===t&&s.navTextActive]}>{t.toUpperCase()}</Text></Pressable>)}</View>
    {tab==='Artists' && <ScrollView contentContainerStyle={s.content}>
      <View style={s.hero}><Text style={s.heroEyebrow}>INDEPENDENT SOUND. LOCAL CULTURE.</Text><Text style={s.heroTitle}>Find your{ '\n'}<Text style={{color:COLORS.green}}>frequency.</Text></Text><Text style={s.heroBody}>Discover Johannesburg's underground DJs and producers.</Text></View>
      <TextInput value={query} onChangeText={setQuery} placeholder="Search artists, areas or sounds..." placeholderTextColor={COLORS.muted} style={s.search}/>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8, paddingBottom:14}}>{genres.map(g=><Pressable key={g} onPress={()=>setGenre(g)} style={[s.filter,genre===g&&s.filterActive]}><Text style={[s.filterText,genre===g&&s.filterTextActive]}>{g}</Text></Pressable>)}</ScrollView>
      <View style={s.sectionRow}><Text style={s.sectionTitle}>TOP 10 JOZI DJS</Text><Text style={s.count}>{filtered.length} DJS</Text></View>
      <Text style={s.demoNote}>CURATED SELECTION · NOT AN OFFICIAL RANKING</Text>
      {filtered.map(a=><ArtistCard key={a.name} artist={a}/>)}
      <Text style={s.footer}>A PLATFORM FOR THE SOUND OF JOZI.</Text>
    </ScrollView>}
    {tab==='Mixes' && <MixesScreen/>}
    {tab==='Events' && <ScrollView contentContainerStyle={s.content}><View style={s.hero}><Text style={s.heroEyebrow}>WHERE THE CITY COMES ALIVE</Text><Text style={s.heroTitle}>Upcoming{ '\n'}<Text style={{color:COLORS.pink}}>sessions.</Text></Text><Text style={s.heroBody}>A home for local parties, listening sessions and underground gatherings.</Text></View><View style={s.card}><Text style={s.sectionTitle}>EVENTS ARE COMING</Text><Text style={s.bio}>The event calendar is ready for local promoters and organisers. Listings will appear here once event submissions and publishing are connected.</Text></View></ScrollView>}
    {tab==='Join' && <ScrollView contentContainerStyle={s.content}><View style={s.hero}><Text style={s.heroEyebrow}>YOUR SOUND BELONGS HERE</Text><Text style={s.heroTitle}>Join the{ '\n'}<Text style={{color:COLORS.purple}}>movement.</Text></Text><Text style={s.heroBody}>Submit your details to be considered for the Jozi Underground directory.</Text></View><View style={s.card}><Text style={s.sectionTitle}>ARTIST SUBMISSION</Text><TextInput value={name} onChangeText={setName} placeholder="Artist / DJ name" placeholderTextColor={COLORS.muted} style={s.field}/><TextInput value={area} onChangeText={setArea} placeholder="Your area in Johannesburg" placeholderTextColor={COLORS.muted} style={s.field}/><TextInput value={style} onChangeText={setStyle} placeholder="Genres (e.g. Amapiano, House)" placeholderTextColor={COLORS.muted} style={s.field}/><Pressable onPress={submit} style={s.submit}><Text style={s.submitText}>SUBMIT ARTIST DETAILS</Text></Pressable>{!!message&&<Text style={s.message}>{message}</Text>}</View></ScrollView>}
  </SafeAreaView>;
}
const s = StyleSheet.create({safe:{flex:1,backgroundColor:COLORS.bg},header:{paddingHorizontal:20,paddingTop:14,paddingBottom:18,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},kicker:{color:COLORS.green,fontSize:9,fontWeight:'800',letterSpacing:2},logo:{color:COLORS.text,fontSize:23,fontWeight:'900',letterSpacing:-1,marginTop:5},subtitle:{color:COLORS.muted,fontSize:12,marginTop:3},headerMark:{width:42,height:42,borderRadius:14,backgroundColor:'#242039',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:COLORS.purple},nav:{flexDirection:'row',borderTopWidth:1,borderBottomWidth:1,borderColor:COLORS.line,paddingHorizontal:14},navItem:{paddingVertical:14,paddingHorizontal:15,marginRight:5},navActive:{borderBottomWidth:2,borderBottomColor:COLORS.green},navText:{fontSize:10,color:COLORS.muted,fontWeight:'800',letterSpacing:1},navTextActive:{color:COLORS.green},content:{padding:18,paddingBottom:40},hero:{paddingVertical:18,marginBottom:12},heroEyebrow:{color:COLORS.pink,fontSize:9,fontWeight:'900',letterSpacing:1.8},heroTitle:{color:COLORS.text,fontSize:39,fontWeight:'900',lineHeight:42,marginTop:12},heroBody:{color:COLORS.muted,fontSize:13,lineHeight:20,marginTop:12,maxWidth:300},search:{backgroundColor:COLORS.panel,borderWidth:1,borderColor:COLORS.line,borderRadius:12,paddingHorizontal:15,paddingVertical:13,color:COLORS.text,fontSize:13,marginBottom:13},filter:{borderWidth:1,borderColor:COLORS.line,borderRadius:20,paddingHorizontal:13,paddingVertical:8,backgroundColor:COLORS.panel},filterActive:{backgroundColor:COLORS.green,borderColor:COLORS.green},filterText:{color:COLORS.muted,fontSize:11,fontWeight:'700'},filterTextActive:{color:'#10100D'},sectionRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:7,marginBottom:12},sectionTitle:{color:COLORS.text,fontSize:12,fontWeight:'900',letterSpacing:1.3},count:{color:COLORS.green,fontSize:9,fontWeight:'800',letterSpacing:1},demoNote:{color:COLORS.muted,fontSize:9,fontWeight:'700',letterSpacing:0.6,marginBottom:12},card:{backgroundColor:COLORS.panel,borderColor:COLORS.line,borderWidth:1,borderRadius:16,padding:15,marginBottom:12},artistTop:{flexDirection:'row',alignItems:'center',gap:11},avatar:{width:42,height:42,borderRadius:13,backgroundColor:'#302447',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:COLORS.purple},avatarText:{color:COLORS.green,fontSize:20,fontWeight:'900'},rankBadge:{width:30,height:30,borderRadius:9,backgroundColor:COLORS.panel2,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:COLORS.line},rankText:{color:COLORS.green,fontSize:10,fontWeight:'900'},artistName:{color:COLORS.text,fontSize:15,fontWeight:'800'},muted:{color:COLORS.muted,fontSize:11,marginTop:3},bio:{color:'#C4BDCF',fontSize:12,lineHeight:19,marginTop:13},tags:{flexDirection:'row',flexWrap:'wrap',gap:7,marginTop:12},tag:{color:COLORS.purple,borderColor:'#554477',borderWidth:1,borderRadius:7,paddingHorizontal:8,paddingVertical:5,fontSize:9,fontWeight:'800'},linkBtn:{alignSelf:'flex-start',marginTop:13,paddingVertical:7},linkText:{color:COLORS.green,fontSize:9,fontWeight:'900',letterSpacing:1},footer:{textAlign:'center',color:'#655E70',fontSize:9,letterSpacing:1.5,marginTop:20},field:{backgroundColor:COLORS.bg,borderWidth:1,borderColor:COLORS.line,borderRadius:10,paddingHorizontal:13,paddingVertical:13,color:COLORS.text,fontSize:13,marginTop:12},submit:{backgroundColor:COLORS.green,borderRadius:10,padding:15,alignItems:'center',marginTop:15},submitText:{color:'#10100D',fontWeight:'900',fontSize:11,letterSpacing:1},message:{color:COLORS.green,fontSize:12,lineHeight:18,marginTop:12}});
