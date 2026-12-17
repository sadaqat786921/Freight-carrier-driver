import { createBrowserRouter, createHashRouter, Navigate } from "react-router"
import { Frame } from "@/driver/shell"
import { Forgot, Onboarding, Setup, SignIn, Splash } from "@/driver/auth"
import { HomeScreen, JobDetail, Jobs, Room, Rooms } from "@/driver/trip"
import { BreakHistory, BreakPage } from "@/driver/breaks"
import { AlarmSettings, CallDetail, Calls, Documents, Me } from "@/driver/me"

const createRouter = import.meta.env.VITE_HASH_ROUTER ? createHashRouter : createBrowserRouter

/* EXTRIA Driver App (375 × 812): trip steps, breaks with alarm and AI wake-up call, Transport Room. */
export const router = createRouter([
  {
    element: <Frame />,
    children: [
      { path: "/", element: <Splash /> },
      { path: "/welcome", element: <Onboarding /> },
      { path: "/login", element: <SignIn /> },
      { path: "/forgot", element: <Forgot /> },
      { path: "/setup", element: <Setup /> },
      { path: "/home", element: <HomeScreen /> },
      { path: "/jobs", element: <Jobs /> },
      { path: "/jobs/:id", element: <JobDetail /> },
      { path: "/break", element: <BreakPage /> },
      { path: "/breaks", element: <BreakHistory /> },
      { path: "/room", element: <Rooms /> },
      { path: "/room/:id", element: <Room /> },
      { path: "/me", element: <Me /> },
      { path: "/calls", element: <Calls /> },
      { path: "/calls/:id", element: <CallDetail /> },
      { path: "/documents", element: <Documents /> },
      { path: "/settings", element: <AlarmSettings /> },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
])
