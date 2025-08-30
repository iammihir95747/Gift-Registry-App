import React, { useEffect } from 'react';
import { Stack } from "expo-router";
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';
import { useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { useUserStore } from '@/store/userStore';
import { useEventsStore } from '@/store/eventsStore';
import { supabase } from '@/lib/supabase';
import GlobalLayout from '@/components/GlobalLayout';


export default function RootLayout() {
  const router = useRouter();
  const { setUser, setSession, refreshSession } = useUserStore();
  const { syncWithSupabase, ensureTablesExist } = useEventsStore();

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          setSession(session);
          await refreshSession();
        }

        const { data: { subscription } } = supabase.auth.onAuthStateChange(
          async (event, session) => {
            setSession(session);
            if (event === 'SIGNED_IN' && session) await refreshSession();
            else if (event === 'SIGNED_OUT') {
              setUser(null);
              setSession(null);
            } else if (event === 'TOKEN_REFRESHED' && session) {
              await refreshSession();
            }
          }
        );

        const tablesExist = await ensureTablesExist();
        if (tablesExist) await syncWithSupabase();
        else console.warn("DB tables missing, working offline");

        return () => subscription.unsubscribe();
      } catch (error) {
        console.error('Auth initialization error:', error);
      }
    };

    initializeAuth();

    // --- Deep linking handler ---
    const handleDeepLink = (event: { url: string }) => {
      if (!event.url) return;

      const { path, queryParams } = Linking.parse(event.url);

      if (
        path === 'reset-password' &&
        queryParams?.access_token &&
        queryParams?.email
      ) {
        router.push({
          pathname: '/ForgetPassword',
          params: {
            email: queryParams.email,
            token: queryParams.access_token,
          },
        });
      } else if (path === 'event' && queryParams?.id) {
        router.push(`/event/${queryParams.id}`);
      } else if (path === 'gift' && queryParams?.id) {
        router.push(`/gift/${queryParams.id}`);
      } else if (path === 'join' && queryParams?.code) {
        router.push(`/join?code=${queryParams.code}`);
      }
    };

    const subscription = Linking.addEventListener('url', handleDeepLink);

    (async () => {
      const initialUrl = await Linking.getInitialURL();
      if (initialUrl) handleDeepLink({ url: initialUrl });
    })();

    return () => subscription.remove();
  }, [router]);

  return (
    <GlobalLayout>
      <StatusBar 
        style="dark" 
        backgroundColor={Platform.OS === 'android' ? '#FFFFFF' : undefined}
        translucent={false}
      />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#FFFFFF' },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="event/[id]" />
        <Stack.Screen name="event/[id]/edit" />
        <Stack.Screen name="event/[id]/gifts" />
        <Stack.Screen name="gift/[id]" />
        <Stack.Screen name="gift/[id]/edit" />
        <Stack.Screen name="gift/create" />
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
        <Stack.Screen name="join" />
        <Stack.Screen name="ForgetPassword" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="gifts" />
        <Stack.Screen name="modal" />
        <Stack.Screen name="+not-found" />
        <Stack.Screen name="profile/edit" />
        <Stack.Screen name="profile/settings" />
        <Stack.Screen name="profile/subscription" />
        <Stack.Screen name="profile/notifications" />
        <Stack.Screen name="profile/privacy" />
        <Stack.Screen name="profile/change-password" />
      </Stack>
    </GlobalLayout>
  );
}
