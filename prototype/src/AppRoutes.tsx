import { useLayoutEffect, useRef } from "react";
import { Navigate, Route, Routes, useLocation, useNavigationType } from "react-router";
import { APP_TABS, AppTabs } from "./components/AppTabs";
import { CheckScreen, MeasurementEntry } from "./components/CheckScreens";
import { NameEntry } from "./components/NameEntry";
import { MethodScreen, Onboarding, WelcomeScreen, WorkPage } from "./components/Onboarding";
import { ChallengeDetail, ChallengeScreen, ChangeScreen, ChooseScreen, SettingsScreen } from "./components/WellbeingScreens";
import { FITPHONE_STEPS } from "./lib/fitphone-steps";
import {
  CHALLENGE_DETAIL_PATH,
  CHALLENGE_PATH,
  CHANGE_PATH,
  CHECK_PATH,
  CHOOSE_PATH,
  ENTRY_PATH,
  HOME_PATH,
  INTRO_VIDEO_PATH,
  METHOD_PATH,
  NAME_PATH,
  SETTINGS_PATH,
  WELCOME_PATH,
} from "./lib/navigation";
import { hasCompletedOnboarding } from "./lib/onboarding-profile";

const stepScreens = {
  [CHECK_PATH]: CheckScreen,
  [CHOOSE_PATH]: ChooseScreen,
  [CHALLENGE_PATH]: ChallengeScreen,
  [CHANGE_PATH]: ChangeScreen,
};

function LandingScreen() {
  const { search, hash } = useLocation();
  return hasCompletedOnboarding()
    ? <Navigate to={{ pathname: HOME_PATH, search, hash }} replace />
    : <WelcomeScreen />;
}

export function AppRoutes() {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const previousPath = useRef(pathname);

  useLayoutEffect(() => {
    if (previousPath.current !== pathname && navigationType !== "POP") {
      window.scrollTo(0, 0);
    }
    previousPath.current = pathname;
  }, [pathname, navigationType]);

  return (
    <Routes>
      <Route element={<AppTabs />}>
        {APP_TABS.map(({ href, label, Screen }) => (
          <Route
            key={href}
            path={href}
            element={
              <>
                <title>{`${label} · Fitphone`}</title>
                <Screen />
              </>
            }
          />
        ))}
      </Route>
      <Route element={<Onboarding />}>
        <Route index element={<LandingScreen />} />
        <Route path={WELCOME_PATH} element={<WelcomeScreen />} />
        <Route path="*" element={<WelcomeScreen />} />
      </Route>
      <Route element={<Onboarding variant="name" />}>
        <Route path={NAME_PATH} element={<NameEntry />} />
      </Route>
      <Route element={<Onboarding variant="work" />}>
        {FITPHONE_STEPS.map(({ href, title }) => {
          const Screen = stepScreens[href];
          return <Route key={href} path={href} element={<WorkPage title={title}><Screen /></WorkPage>} />;
        })}
        <Route path={METHOD_PATH} element={<MethodScreen />} />
        <Route path={INTRO_VIDEO_PATH} element={
          <WorkPage title="Introductievideo"><p>De introductievideo is nog niet beschikbaar.</p></WorkPage>
        } />
        <Route path={ENTRY_PATH} element={
          <WorkPage title="Gegevens invullen" back={{ to: CHECK_PATH, label: "Terug naar Check", keepStepsSource: true }}>
            <MeasurementEntry />
          </WorkPage>
        } />
        <Route path={CHALLENGE_DETAIL_PATH} element={
          <WorkPage title="24-uurschallenge" back={{ to: CHALLENGE_PATH, label: "Terug naar Challenge", keepStepsSource: true }}>
            <ChallengeDetail />
          </WorkPage>
        } />
        <Route path={SETTINGS_PATH} element={
          <WorkPage title="Instellingen" back={{ to: HOME_PATH, label: "Terug naar Home" }}>
            <SettingsScreen />
          </WorkPage>
        } />
      </Route>
    </Routes>
  );
}
