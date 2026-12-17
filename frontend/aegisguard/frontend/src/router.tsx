import { createBrowserRouter } from "react-router-dom";
import AppLayout from "./components/app/AppLayout";
import { RequireAdmin, RequireAuth } from "./components/app/Guards";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Console from "./pages/Console";
import Audit from "./pages/Audit";
import Evaluation from "./pages/Evaluation";
import About from "./pages/About";
import Account from "./pages/Account";
import AdminUsers from "./pages/AdminUsers";

export const router = createBrowserRouter([
  { path: "/", element: <Home /> },
  { path: "/login", element: <Login /> },
  { path: "/signup", element: <Signup /> },
  {
    element: <RequireAuth />,
    children: [{
      element: <AppLayout />,
      children: [
        { path: "/console", element: <Console /> },
        { path: "/audit", element: <Audit /> },
        { path: "/evaluation", element: <Evaluation /> },
        { path: "/about", element: <About /> },
        { path: "/account", element: <Account /> },
        { element: <RequireAdmin />, children: [{ path: "/admin/users", element: <AdminUsers /> }] },
      ],
    }],
  },
]);
