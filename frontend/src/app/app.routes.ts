import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard', title: 'Dashboard',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.DashboardPage),
  },

  { path: 'customers', title: 'Customers',
    loadComponent: () => import('./features/customers/customer-list').then((m) => m.CustomerListPage) },
  { path: 'customers/new', title: 'New Customer',
    loadComponent: () => import('./features/customers/customer-form').then((m) => m.CustomerFormPage) },
  { path: 'customers/:id', title: 'Customer Details',
    loadComponent: () => import('./features/customers/customer-detail').then((m) => m.CustomerDetailPage) },
  { path: 'customers/:id/edit', title: 'Edit Customer',
    loadComponent: () => import('./features/customers/customer-form').then((m) => m.CustomerFormPage) },

  { path: 'products', title: 'Insurance Products',
    loadComponent: () => import('./features/products/product-list').then((m) => m.ProductListPage) },
  { path: 'products/new', title: 'New Product',
    loadComponent: () => import('./features/products/product-form').then((m) => m.ProductFormPage) },
  { path: 'products/:id/edit', title: 'Edit Product',
    loadComponent: () => import('./features/products/product-form').then((m) => m.ProductFormPage) },

  { path: 'policies', title: 'Policies',
    loadComponent: () => import('./features/policies/policy-list').then((m) => m.PolicyListPage) },
  { path: 'policies/new', title: 'Issue Policy',
    loadComponent: () => import('./features/policies/policy-form').then((m) => m.PolicyFormPage) },
  { path: 'policies/:id', title: 'Policy Details',
    loadComponent: () => import('./features/policies/policy-detail').then((m) => m.PolicyDetailPage) },
  { path: 'policies/:id/edit', title: 'Edit Policy',
    loadComponent: () => import('./features/policies/policy-form').then((m) => m.PolicyFormPage) },

  { path: 'claims', title: 'Claims',
    loadComponent: () => import('./features/claims/claim-list').then((m) => m.ClaimListPage) },
  { path: 'claims/new', title: 'Register Claim',
    loadComponent: () => import('./features/claims/claim-form').then((m) => m.ClaimFormPage) },
  { path: 'claims/:id', title: 'Claim Details',
    loadComponent: () => import('./features/claims/claim-detail').then((m) => m.ClaimDetailPage) },
  { path: 'claims/:id/edit', title: 'Edit Claim',
    loadComponent: () => import('./features/claims/claim-form').then((m) => m.ClaimFormPage) },

  { path: 'documents', title: 'Claim Documents',
    loadComponent: () => import('./features/documents/document-list').then((m) => m.DocumentListPage) },

  { path: '**', redirectTo: 'dashboard' },
];
