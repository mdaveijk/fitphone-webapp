import { useLayoutEffect, useRef } from "react";
import { Navigate, Route, Routes, useLocation, useNavigationType } from "react-router";
import { APP_TABS, AppTabs } from "./components/AppTabs";
import { ChallengeEditorRoute } from "./components/ChallengeEditor";
import { ChallengeReview, ChallengeScreen, LegacyCategoryChallenge } from "./components/ChallengeScreens";
import { CheckBehavior, CheckFlow, CheckHabits, CheckReflect } from "./components/CheckFlow";
import { CheckScreen } from "./components/CheckScreens";
import { ChooseActivityScreen, ChooseFlow, ChooseOverview, ChooseThemeScreen } from "./components/ChooseScreens";
import { DayIntroduction, DayOverview, DayQuestionScreen } from "./components/DayAssessmentScreens";
import { DayChallengeSetup, DayChooseHabit } from "./components/DayChallengeScreens";
import { NameEntry } from "./components/NameEntry";
import { MethodScreen, Onboarding, WelcomeScreen, WorkPage } from "./components/Onboarding";
import { ChangeScreen, SettingsScreen } from "./components/WellbeingScreens";
import { FITPHONE_STEPS } from "./lib/fitphone-steps";
import {
  CHALLENGE_DETAIL_PATH,
  CHALLENGE_EDIT_PATH,
  CHALLENGE_NEW_PATH,
  CHALLENGE_PATH,
  CHALLENGE_REVIEW_PATH,
  CHANGE_PATH,
  CHECK_HABITS_PATH,
  CHECK_PATH,
  CHECK_REFLECTION_PATH,
  CHOOSE_PATH,
  DAY_CHOOSE_PATH,
  DAY_INTRO_PATH,
  DAY_OVERVIEW_PATH,
  DAY_QUESTIONS_PATH,
  DAY_SETUP_PATH,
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
    if (previousPath.current !== pathname) {
      document.querySelector(".fitphone-scroll")?.scrollTo(0, 0);
      if (navigationType !== "POP") window.scrollTo(0, 0);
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
          if (href === CHOOSE_PATH || href === CHALLENGE_PATH) return null;
          const Screen = stepScreens[href];
          return <Route key={href} path={href} element={<WorkPage title={title}><Screen /></WorkPage>} />;
        })}
        <Route path={CHOOSE_PATH} element={<ChooseFlow />}>
          <Route index element={<ChooseOverview />} />
          <Route path="themas/:categoryId" element={<ChooseThemeScreen />} />
          <Route path="themas/:categoryId/:activityId/:questionId?" element={<ChooseActivityScreen />} />
          <Route path="doelen/:goalId/:questionId?" element={<ChooseActivityScreen />} />
        </Route>
        <Route path={METHOD_PATH} element={<MethodScreen />} />
        <Route path={INTRO_VIDEO_PATH} element={
          <WorkPage title="Introductievideo"><p>De introductievideo is nog niet beschikbaar.</p></WorkPage>
        } />
        <Route element={<CheckFlow />}>
          <Route path={ENTRY_PATH} element={<CheckBehavior />} />
          <Route path={CHECK_HABITS_PATH} element={<CheckHabits />} />
          <Route path={CHECK_REFLECTION_PATH} element={<CheckReflect />} />
          <Route path={DAY_INTRO_PATH} element={<DayIntroduction />} />
          <Route path={DAY_QUESTIONS_PATH} element={<DayQuestionScreen />} />
          <Route path={DAY_OVERVIEW_PATH} element={<DayOverview />} />
        </Route>
        <Route path={DAY_CHOOSE_PATH} element={<DayChooseHabit />} />
        <Route path={DAY_SETUP_PATH} element={<DayChallengeSetup />} />
        <Route path={CHALLENGE_PATH} element={<ChallengeScreen />} />
        <Route path={CHALLENGE_NEW_PATH} element={<ChallengeEditorRoute />} />
        <Route path={CHALLENGE_REVIEW_PATH} element={<ChallengeReview />} />
        <Route path={CHALLENGE_EDIT_PATH} element={<ChallengeEditorRoute />} />
        <Route path={CHALLENGE_DETAIL_PATH} element={<LegacyCategoryChallenge />} />
        <Route path={SETTINGS_PATH} element={
          <WorkPage title="Instellingen" back={{ to: HOME_PATH, label: "Terug naar Home" }}>
            <SettingsScreen />
          </WorkPage>
        } />
      </Route>
    </Routes>
  );
}
