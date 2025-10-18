import React, { useState } from 'react';
import { View, TextInput, StyleSheet, Text, Pressable, Keyboard } from 'react-native';
import { RFValue } from 'react-native-responsive-fontsize';
import Colors from '../constants/Colors';
import Fonts from '../constants/Fonts';

export default function HomeScreen() {
  const [url, setUrl] = useState('');

  const handleAnalyze = () => {
    if (!url.trim()) return;
    Keyboard.dismiss();
    console.log('URL sent:', url);

  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Product Analysis
</Text>

      <TextInput
        value={url}
        onChangeText={setUrl}
        placeholder="You can paste the URL of the product you want to review here."
        placeholderTextColor={Colors.grayText ?? '#a0a7b3'}
        style={styles.input}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
      />

      <Pressable
        style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}
        onPress={handleAnalyze}>
        <Text style={styles.buttonText}>Analyze</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.grayLight,
    padding: RFValue(20),
    justifyContent: 'center',
  },
  title: {
    fontSize: RFValue(22),
    color: Colors.grayText,
    fontFamily: Fonts.bold,
    marginBottom: RFValue(16),
    textAlign: 'center',
  },
  input: {
    backgroundColor: Colors.blue,
    borderRadius: RFValue(14),
    paddingHorizontal: RFValue(14),
    paddingVertical: RFValue(12),
    color: '#e6eef7',
    fontSize: RFValue(14),
    fontFamily: Fonts.bold,
    borderWidth: 1,
    borderColor: 'rgba(248, 202, 202, 0.54)',
    marginBottom: RFValue(16),
  },
  
  button: {
    backgroundColor: Colors.primary ?? '#14a5a3',

    borderRadius: RFValue(14),
    alignItems: 'center',
    paddingVertical: RFValue(14),
  },
  buttonText: {
    color: '#255472ff',
    fontFamily: Fonts.bold,
    fontSize: RFValue(15),
  },
});
