import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import { setMode } from '@/features/progress/account-store';

// Testing Library only cleans up on its own when test globals are enabled, and this project imports them explicitly.
afterEach(cleanup);

// In the app the header settles this after reading the session; most tests are about a guest. Account tests set
// their own mode.
beforeEach(() => setMode({ kind: 'guest' }));
