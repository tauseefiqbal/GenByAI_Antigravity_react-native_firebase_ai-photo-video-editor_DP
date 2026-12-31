import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { Button } from '@/components/ui/Button';

describe('Button component', () => {
  test('renders label and invokes onPress when tapped', () => {
    const onPress = jest.fn();
    const { getByText } = render(
      <Button title="Export Video" onPress={onPress} />
    );

    fireEvent.press(getByText('Export Video'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  test('does not invoke onPress while loading or disabled', () => {
    const onPress = jest.fn();
    const { getByRole } = render(
      <Button title="Processing" onPress={onPress} loading />
    );

    fireEvent.press(getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
  });
});
