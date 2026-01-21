const express = require('express');
const router = express.Router();
const Handler = require('./handler/main');
const messages = require('./utils/messages.json');


router.use((req, res, next) => {
  // Permite acesso sem token apenas para login, cadastro e PATCH status com Basic Auth
  if (
    (req.method === 'POST' && req.path === '/login') ||
    (req.method === 'POST' && req.path === '/users') ||
    (req.method === 'PATCH' && req.path === '/status/basicauth')
  ) {
    return next();
  }
  Handler.User.verifyToken(req, res, next);
});

router.post("/login", Handler.User.login);

router.get("/users", Handler.User.onGet);
router.get("/users/:id", Handler.User.onGetByID);
router.post("/users", Handler.User.onPost);
router.patch("/users", Handler.User.onPatch);
router.delete("/users", Handler.User.onDelete);

router.get("/locations", Handler.Location.onGet);
router.get("/locations/:id", Handler.Location.onGetByID);
router.post("/locations", Handler.Location.onPost);
router.patch("/locations", Handler.Location.onPatch);
router.patch("/locations/:id", Handler.Location.onPatch);
router.delete("/locations", Handler.Location.onDelete);

router.get("/loctypes", Handler.Location.returnTypes);
router.get("/loctypes/:type", Handler.Location.onGetByType);

router.get("/schedules", Handler.Schedule.onGet);
router.get("/schedules/UID/:userID", Handler.Schedule.onGetByUserID);
router.post("/schedules", Handler.Schedule.onPost);  
router.patch("/schedules", Handler.Schedule.onPatch);
router.patch("/schedules/:id", Handler.Schedule.onPatch);
router.delete("/schedules", Handler.Schedule.onDelete);

router.get("/schedules/status", Handler.Schedule.returnAvaliabilityArray);
router.post("/schedules/checkinout", Handler.Schedule.onCheckInOut);

router.get("/ratings", Handler.Rating.onGet);
router.get("/ratings/:id", Handler.Rating.onGetByID);
router.post("/ratings", Handler.Rating.onPost);
router.patch("/ratings", Handler.Rating.onPatch);
router.delete("/ratings", Handler.Rating.onDelete);

router.get("/status", Handler.Status.onGet);
router.get("/status/:id", Handler.Status.onGetByID);
router.get("/status/loc/:locId", Handler.Status.onGetByLocID);
router.post("/status", Handler.Status.onPost);
router.patch("/status", Handler.Status.onPatch);
router.patch("/status/basicauth", Handler.Status.onPatchWithBasicAuth);
router.delete("/status", Handler.Status.onDelete);

router.get("/config", Handler.Config.onGet);
router.post("/config", Handler.Config.onPost);

router.all("/", (req, res) => {
  res.status(403).send(messages.standard);
});

module.exports = router;