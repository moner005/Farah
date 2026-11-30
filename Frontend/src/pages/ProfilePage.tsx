import { useEffect, useState } from 'react';
import { ApiError, apiClient } from '@/api/client';
import type { Account, ProfileUpdate } from '@/api/authContract';
import { ProfileView, type ProfileState } from '@/features/account/ProfileView';
import { ApplicationStatus } from '@/features/account/AccountSections';
import { useOwnerApplication } from '@/features/account/useOwnerApplication';
import { useAuth } from '@/features/auth/session';

type Props = { accessToken: string; userId: string };

function verifyAccount(account: Account, userId: string) {
  if (account.id !== userId) throw new ApiError('invalid-response');
  if (account.status !== 'ACTIVE') throw new ApiError('unauthorized', 401);
  return account;
}

function VerifiedProfile({ accessToken, userId }: Props) {
  const { session, logout, syncAccount } = useAuth();
  const [state, setState] = useState<ProfileState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const application = useOwnerApplication(state.status !== 'loading');
  const role =
    session.status === 'authenticated' ? session.user.role : undefined;

  useEffect(() => {
    const controller = new AbortController();
    void apiClient
      .getCurrentAccount(accessToken, controller.signal)
      .then((account) => {
        if (controller.signal.aborted) return;
        const user = verifyAccount(account, userId);
        syncAccount(accessToken, user);
        setState({ status: 'ready', user });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && error.kind === 'unauthorized') {
          logout();
          return;
        }
        setState({
          status: 'error',
          retry: () => {
            setState({ status: 'loading' });
            setAttempt((value) => value + 1);
          },
        });
      });
    return () => controller.abort();
  }, [accessToken, attempt, logout, syncAccount, userId]);

  async function save(patch: ProfileUpdate, signal: AbortSignal) {
    try {
      const user = verifyAccount(
        await apiClient.updateCurrentAccount(accessToken, patch, signal),
        userId,
      );
      signal.throwIfAborted();
      syncAccount(accessToken, user);
      return user;
    } catch (error) {
      if (
        !signal.aborted &&
        error instanceof ApiError &&
        error.kind === 'unauthorized'
      )
        logout();
      throw error;
    }
  }

  return (
    <ProfileView
      state={state}
      save={save}
      role={role}
      application={
        role !== 'SITE_OWNER' && (
          <ApplicationStatus
            state={application.state}
            refresh={application.refresh}
            showApplyLink
          />
        )
      }
    />
  );
}

export function ProfilePage() {
  const { session } = useAuth();
  if (session.status !== 'authenticated') return null;
  return (
    <VerifiedProfile
      key={session.user.id}
      userId={session.user.id}
      accessToken={session.accessToken}
    />
  );
}
