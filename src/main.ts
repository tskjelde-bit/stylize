import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';
import { wardrobeStore } from '$lib/state';

// Hydrate from localStorage BEFORE mounting so components never see
// a flash of empty state (PERS-01..05 boot guarantee). loadWardrobe is
// synchronous (localStorage is sync), so no await is needed.
wardrobeStore.initialize();

const app = mount(App, {
  target: document.getElementById('app')!,
});

export default app;
