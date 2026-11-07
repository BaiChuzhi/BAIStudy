const { app } = require('electron');
app.whenReady().then(() => {
  console.log('app.getName() =', app.getName());
  console.log('appPath       =', app.getPath('appPath'));
  console.log('userData      =', app.getPath('userData'));
  app.quit();
});
