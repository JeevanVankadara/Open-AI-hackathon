// Runs a task again and again, and waits between runs. A failed run is logged and tried again.
// The task can return true to run again at once.
const startLoop = async (name, task, waitMs) => {
  while (true) {
    let hasMoreWork = false;
    try {
      hasMoreWork = await task();
    } catch (error) {
      console.error(`${name} failed:`, error.code || error.name);
    }

    if (hasMoreWork !== true) {
      await new Promise((resolve) => { setTimeout(resolve, waitMs); });
    }
  }
};

module.exports = { startLoop };
