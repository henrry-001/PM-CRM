import { createApp } from 'vue';
import './styles.css';
import App from './App.vue';

try {
  createApp(App).mount('#app');
} catch (error) {
  const app = document.querySelector('#app');
  if (app) {
    app.innerHTML = `
      <div class="runtime-error">
        <strong>PM Workbench 加载失败</strong>
        <span>${error instanceof Error ? error.message : String(error)}</span>
      </div>
    `;
  }
  throw error;
}
