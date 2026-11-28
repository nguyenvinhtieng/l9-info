import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom";
import Layout from "./components/Layout";
import { Loading } from "./components/ui";
import { LangProvider } from "./lib/i18n";
import "./index.css";

const page = (load: () => Promise<{ default: React.ComponentType }>) => {
  const C = lazy(load);
  return (
    <Suspense fallback={<Loading />}>
      <C />
    </Suspense>
  );
};

const basename =
  import.meta.env.BASE_URL !== "/"
    ? import.meta.env.BASE_URL.replace(/\/$/, "")
    : undefined;

const router = createBrowserRouter(
  [{
    element: <Layout />,
    children: [
      { path: "/", element: <Navigate to="/items" replace /> },
      { path: "/items", element: page(() => import("./pages/Items")) },
      { path: "/items/:id", element: page(() => import("./pages/ItemDetail")) },
      { path: "/monsters", element: page(() => import("./pages/Monsters")) },
      { path: "/monsters/:id", element: page(() => import("./pages/MonsterDetail")) },
      { path: "/skills", element: page(() => import("./pages/Skills")) },
      { path: "/classes", element: page(() => import("./pages/Classes")) },
      { path: "/carving", element: page(() => import("./pages/Carving")) },
      { path: "/stats", element: page(() => import("./pages/Stats")) },
      { path: "/weapons", element: page(() => import("./pages/Weapons")) },
      { path: "/armor", element: page(() => import("./pages/Armor")) },
      { path: "/relics", element: page(() => import("./pages/Relics")) },
      { path: "/avatars", element: page(() => import("./pages/Avatars")) },
      { path: "/mounts", element: page(() => import("./pages/Mounts")) },
      { path: "/artifacts", element: page(() => import("./pages/Artifacts")) },
      { path: "/conquest", element: page(() => import("./pages/Conquest")) },
      { path: "*", element: page(() => import("./pages/NotFound")) },
    ],
  }],
  { basename },
);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LangProvider>
      <RouterProvider router={router} />
    </LangProvider>
  </StrictMode>,
);
