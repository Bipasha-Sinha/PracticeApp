import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Brand, Spacing } from '@/constants/theme';

// "View Orders" from the web page is left out: order history is out of scope.
export default function OrderSuccessScreen() {
  function continueShopping() {
    if (router.canGoBack()) {
      router.dismissTo('/');
    } else {
      router.replace('/');
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>
          Order Placed Successfully!
        </Text>
        <Text style={styles.body}>
          Thank you for your purchase. Your order has been received and is being processed. You will receive a
          confirmation email shortly.
        </Text>
        <Button label="Continue Shopping" onPress={continueShopping} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Brand.screen },
  content: { flex: 1, justifyContent: 'center', gap: Spacing.four, padding: Spacing.four },
  title: { fontSize: 28, fontWeight: 700, textAlign: 'center', color: '#15803d' },
  body: { fontSize: 16, lineHeight: 24, textAlign: 'center', color: Brand.label },
});
