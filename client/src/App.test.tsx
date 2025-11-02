import React from 'react';
import { render, screen } from '@testing-library/react';
import App from './App';

test('renders app component', () => {
  render(<App />);
  const element = screen.getByText(/welcome/i); // change this to match what your app renders
  expect(element).toBeInTheDocument();
});
