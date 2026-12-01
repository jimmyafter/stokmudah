import { OnboardingFlow } from '@/components/onboarding-flow';

/** The same screens again, opened from Settings. Keeps all items and settings. */
export default function Tour() {
  return <OnboardingFlow replay />;
}
