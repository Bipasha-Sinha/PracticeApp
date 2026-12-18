import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { LoginForm } from '@/components/login-form';

const onSubmit = jest.fn();

beforeEach(() => {
  onSubmit.mockReset();
  onSubmit.mockResolvedValue(undefined);
});

async function fillAndSubmit(email: string, password: string) {
  await fireEvent.changeText(screen.getByLabelText('Email'), email);
  await fireEvent.changeText(screen.getByLabelText('Password'), password);
  await fireEvent.press(screen.getByRole('button', { name: 'Login' }));
}

it('shows the same text as the web login page', async () => {
  await render(<LoginForm onSubmit={onSubmit} />);

  expect(screen.getByRole('header', { name: 'Login' })).toBeOnTheScreen();
  expect(screen.getByPlaceholderText('Enter your email')).toBeOnTheScreen();
  expect(screen.getByPlaceholderText('Enter your password')).toBeOnTheScreen();
  expect(screen.getByText('Accounts are created by an administrator.')).toBeOnTheScreen();
});

it('sets up the keyboard and autofill', async () => {
  await render(<LoginForm onSubmit={onSubmit} />);

  expect(screen.getByLabelText('Email').props).toMatchObject({
    keyboardType: 'email-address',
    autoCapitalize: 'none',
    autoCorrect: false,
    autoComplete: 'email',
    returnKeyType: 'next',
  });
  expect(screen.getByLabelText('Password').props).toMatchObject({
    autoComplete: 'current-password',
    secureTextEntry: true,
  });
});

it('submits the typed values', async () => {
  await render(<LoginForm onSubmit={onSubmit} />);

  await fillAndSubmit(' john@test.com ', ' john123 ');

  expect(onSubmit).toHaveBeenCalledWith(' john@test.com ', ' john123 ');
});

it('submits from the password keyboard', async () => {
  await render(<LoginForm onSubmit={onSubmit} />);
  await fireEvent.changeText(screen.getByLabelText('Email'), 'john@test.com');
  await fireEvent.changeText(screen.getByLabelText('Password'), 'john123');

  await fireEvent(screen.getByLabelText('Password'), 'submitEditing');

  expect(onSubmit).toHaveBeenCalledTimes(1);
});

it('asks for empty fields without submitting', async () => {
  await render(<LoginForm onSubmit={onSubmit} />);

  await fillAndSubmit('', '');

  expect(screen.getByText('Enter your email address.')).toBeOnTheScreen();
  expect(screen.getByText('Enter your password.')).toBeOnTheScreen();
  expect(onSubmit).not.toHaveBeenCalled();
});

it('rejects a malformed email, and clears the message on edit', async () => {
  await render(<LoginForm onSubmit={onSubmit} />);

  await fillAndSubmit('john@', 'john123');

  expect(screen.getByText('Enter a valid email address.')).toBeOnTheScreen();
  expect(onSubmit).not.toHaveBeenCalled();

  await fireEvent.changeText(screen.getByLabelText('Email'), 'john@test.com');
  expect(screen.queryByText('Enter a valid email address.')).toBeNull();
});

it('is disabled while submitting and ignores further attempts', async () => {
  let finish = () => {};
  onSubmit.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
  await render(<LoginForm onSubmit={onSubmit} />);

  await fillAndSubmit('john@test.com', 'john123');

  const button = screen.getByRole('button', { name: 'Logging in...' });
  expect(button).toBeDisabled();
  await fireEvent.press(button);
  await fireEvent(screen.getByLabelText('Password'), 'submitEditing');
  expect(onSubmit).toHaveBeenCalledTimes(1);

  await act(async () => finish());
  expect(screen.getByRole('button', { name: 'Login' })).toBeEnabled();
});

it('announces a failed login, keeps the email and allows a retry', async () => {
  onSubmit.mockRejectedValueOnce(new Error('Incorrect email or password'));
  await render(<LoginForm onSubmit={onSubmit} />);

  await fillAndSubmit('john@test.com', 'wrong');

  expect(screen.getByRole('alert')).toHaveTextContent('Incorrect email or password');
  expect(screen.getByLabelText('Email')).toHaveDisplayValue('john@test.com');

  await fireEvent.press(screen.getByRole('button', { name: 'Login' }));
  expect(onSubmit).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole('alert')).toBeNull();
});

it('shows and hides the password, with matching visible text', async () => {
  await render(<LoginForm onSubmit={onSubmit} />);

  await fireEvent.press(screen.getByText('Show password'));
  expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(false);

  await fireEvent.press(screen.getByTestId('Hide password'));
  expect(screen.getByLabelText('Password').props.secureTextEntry).toBe(true);
});

it.each([
  ['Email', 'Email'],
  ['Password', 'Password'],
  ['Show password', 'Show password'],
  ['Login', 'Login'],
])('gives the "%s" control a matching testID and label', async (label, testID) => {
  await render(<LoginForm onSubmit={onSubmit} />);

  expect(screen.getByTestId(testID)).toBe(screen.getByLabelText(label));
});

it('keeps the Login testID while submitting', async () => {
  onSubmit.mockReturnValue(new Promise<void>(() => {}));
  await render(<LoginForm onSubmit={onSubmit} />);

  await fillAndSubmit('john@test.com', 'john123');

  expect(screen.getByTestId('Login')).toHaveTextContent('Logging in...');
});
