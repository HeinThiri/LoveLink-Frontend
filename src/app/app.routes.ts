import { Routes } from "@angular/router";

export const routes: Routes = [
  { path: "", pathMatch: "full", children: [] },
  { path: "login", children: [] },
  { path: "register", children: [] },
  { path: "overview", children: [] },
  { path: "discover", children: [] },
  { path: "matches", children: [] },
  { path: "chat", children: [] },
  { path: "edit-profile", children: [] },
  { path: "**", redirectTo: "" },
];
