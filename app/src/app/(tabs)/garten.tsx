import { useIsFocused } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Garten } from '../../lib/garten';
import { GARTEN } from '../../lib/theme';

// Einmal geöffnet, bleibt der Garten bestehen: Beim Zurückkommen ist er sofort da, mit demselben Ausschnitt.
export default function GartenTab() {
  const offen = useIsFocused(), [war, setWar] = useState(offen); if (offen && !war) setWar(true);
  return <View style={{ flex: 1, backgroundColor: GARTEN }}>{war && <Garten aktiv={offen} />}</View>;
}
