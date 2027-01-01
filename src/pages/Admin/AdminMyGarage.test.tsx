import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import AdminMyGarage from './AdminMyGarage';
import * as adminService from '../../services/apiServices/adminService';

vi.mock('../../services/apiServices/adminService');

type Stats = Extract<adminService.MyGarageStats, { connected: true }>;
/** What a backend from before these cards answers. */
const old: Stats = {
  connected: true,
  settings: { purchases: true, requirePlus: true, referrals: true, minVersionCode: 0, blockedVersionCodes: [] },
  accounts: { total: 120, new1: 0, new7: 0, new30: 0, signedIn: 0, active1: 0, active7: 0, active30: 0, deleted: 0, deleted30: 0 },
  daily: [],
  plus: { paying: 0, granted: 0, plans: [] },
  referrals: { codes: 0, total: 0, rewarded: 0, pending: 0, viaLink: 0, typed: 0, capped: 0, grants: 0, grantedDays: 0 },
  sync: { backupUsers: 0, backupGarages: 0, tables: [], files: { uploaded: 0, bytes: 0, pending: 0, owners: 0 } },
  sharing: { garages: 0, members: {}, invites: {} },
  recentUsers: [],
};
const steps = { signedUp: 120, backup: 80, vehicle: 64, document: 31, logged: 22, saved30: 18 };
const show = (data: Stats) => {
  vi.mocked(adminService.getMyGarageStats).mockResolvedValue({ success: true, data });
  render(<AdminMyGarage />);
};

beforeEach(() => vi.clearAllMocks());

describe('AdminMyGarage', () => {
  it('shows how many people reached each step, and how many cannot be seen', async () => {
    show({ ...old, steps, activity: [] });
    const row = (await screen.findByText('Added a document')).closest('li')!;
    expect(within(row).getByText('31')).toBeInTheDocument();
    expect(within(row).getByText('26%')).toBeInTheDocument();
    expect(screen.getByText(/^Accounts without backup: 40\./)).toBeInTheDocument();
  });

  it('says what each person did', async () => {
    const at = Date.now() - 2 * 60_000;
    show({ ...old, steps, activity: [
      { email: 'a@x.y', name: 'Anu', action: 'added', tbl: 'fuel_logs', count: 1, at },
      { email: 'b@x.y', name: 'Bala', action: 'deleted', tbl: 'documents', count: 5, at: at - 3 * 3_600_000 },
      { email: 'c@x.y', name: null, action: 'joined', tbl: null, count: 1, at: at - 48 * 3_600_000 },
    ] });
    const [a, b, c] = within(await screen.findByRole('list', { name: 'Recent activity' })).getAllByRole('listitem');
    expect(a).toHaveTextContent('Anu added a fuel log');
    expect(a).toHaveTextContent('a@x.y');
    expect(a).toHaveTextContent('2 minutes ago');
    expect(b).toHaveTextContent('Bala deleted 5 documents');
    expect(b).toHaveTextContent('3 hours ago');
    expect(c).toHaveTextContent('No name joined MyGarage');
    expect(c).not.toHaveTextContent('ago');
  });

  it('shows an empty list and zeros when nobody has signed up', async () => {
    show({ ...old, steps: { signedUp: 0, backup: 0, vehicle: 0, document: 0, logged: 0, saved30: 0 }, activity: [] });
    expect(await screen.findByText('No activity yet')).toBeInTheDocument();
    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument();
    expect(screen.queryByText(/without backup/)).not.toBeInTheDocument();
  });

  it('still loads from a backend that does not send these figures', async () => {
    show(old);
    expect(await screen.findByText('Newest accounts')).toBeInTheDocument();
    expect(screen.queryByText('How far people get')).not.toBeInTheDocument();
  });
});
