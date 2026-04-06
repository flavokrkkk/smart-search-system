import RootPage from "./(main)/rootPage";
import ErrorPage from "./(main)/errorPage";
import { createBrowserRouter, Navigate, Outlet } from "react-router-dom";
import { lazy } from "react";
import AuthPage from "./(auth)/authPage";
import { ERouteNames } from "@/shared/lib/routeVariables";

const DashboardPage = lazy(() => import("@/pages/(main)/dashboardPage"));
const SearchPage = lazy(() => import("@/pages/(main)/searchPage"));
const CatalogPage = lazy(() => import("@/pages/(main)/catalogPage"));
const ProductPage = lazy(() => import("@/pages/(main)/productPage"));
const RegisterPage = lazy(() => import("@/pages/(auth)/registerPage"));
const LoginPage = lazy(() => import("@/pages/(auth)/loginPage"));

export const routes = createBrowserRouter([
  {
    path: ERouteNames.DEFAULT_ROUTE,
    element: <RootPage />,
    errorElement: <ErrorPage />,
    children: [
      {
        path: ERouteNames.EMPTY_ROUTE,
        element: <Outlet />,
        children: [
          {
            path: ERouteNames.EMPTY_ROUTE,
            element: <Navigate to={ERouteNames.DASHBOARD_ROUTE} replace />,
          },
          {
            path: ERouteNames.DASHBOARD_ROUTE,
            element: <DashboardPage />,
          },
          {
            path: ERouteNames.SEARCH_ROUTE,
            element: <SearchPage />,
          },
          {
            path: ERouteNames.CATALOG_ROUTE,
            element: <CatalogPage />,
          },
          {
            path: ERouteNames.PRODUCT_ROUTE,
            element: <ProductPage />,
          },
        ],
      },
      {
        path: ERouteNames.AUTH_ROUTE,
        element: <AuthPage />,
        errorElement: <ErrorPage />,
        children: [
          {
            path: ERouteNames.EMPTY_ROUTE,
            element: <Navigate to={ERouteNames.REGISTER_ROUTE} replace />,
          },
          {
            path: ERouteNames.REGISTER_ROUTE,
            element: <RegisterPage />,
          },
          {
            path: ERouteNames.LOGIN_ROUTE,
            element: <LoginPage />,
          },
        ],
      },
    ],
  },
]);
