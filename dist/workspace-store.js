// The HR modules and the Timesheet read and commit the same current workspace.
window.TimeVisionWorkspace={read:()=>db,save:next=>persist(next)};
