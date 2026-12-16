import { render, screen } from '@testing-library/react-native';

import { ThemedText } from '@/components/themed-text';

it('renders its text', async () => {
  await render(<ThemedText>Hello</ThemedText>);

  expect(screen.getByText('Hello')).toBeOnTheScreen();
});
