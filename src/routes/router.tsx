import { createHashRouter, Navigate } from "react-router"
import { defaultCatalog, onSupplements } from "../registry"
import { Library } from "./Library"
import { Stories } from "./Stories"
import { Combinations } from "./Combinations"
import { ExampleRoute } from "./ExampleRoute"
import { MultivitaminIndex } from "./MultivitaminIndex"

import { NotFound } from "./NotFound"

/**
 * Hash routing keeps the site fully static: any host can serve `index.html` and deep links
 * like `#/rubyllm/01-chat-basics/01-bengaluru-inverter-board?step=3` still resolve.
 */
export const router = createHashRouter([
  { path: "/", element: defaultCatalog ? <Navigate replace to={`/${defaultCatalog.id}`} /> : onSupplements ? <Navigate replace to="/combinations" /> : <Library /> },
  { path: "/library", element: <Library /> },
  { path: "/stories", element: <Stories /> },
  { path: "/combinations", element: <Combinations /> },
  {
    path: "/:multivitamin",
    lazy: async () => ({ Component: (await import("./MultivitaminLayout")).MultivitaminLayout }),
    children: [
      { index: true, element: <MultivitaminIndex /> },
      { path: ":feature/:example", element: <ExampleRoute /> },
    ],
  },
  { path: "*", element: <NotFound /> },
])
