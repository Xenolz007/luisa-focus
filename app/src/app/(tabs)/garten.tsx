import { useIsFocused } from 'expo-router';
import { View } from 'react-native';
import { Garten } from '../../lib/garten';

export default function GartenTab() { const offen = useIsFocused(); return <View style={{ flex: 1, backgroundColor: '#5fa443' }}>{offen && <Garten />}</View>; }
