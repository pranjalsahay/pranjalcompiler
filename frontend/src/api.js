import axios from "axios";

const api = axios.create({ baseURL: "/api" });

export const getDashboard = () => api.get("/dashboard").then((r) => r.data);
export const getModels = () => api.get("/models").then((r) => r.data);
export const getFeatures = () => api.get("/features").then((r) => r.data);
export const getThresholds = () => api.get("/thresholds").then((r) => r.data);
export const getPrograms = () => api.get("/programs").then((r) => r.data);
export const getProjects = () => api.get("/projects").then((r) => r.data);
export const getDataset = (params) =>
  api.get("/dataset", { params }).then((r) => r.data);
export const getDistributions = () =>
  api.get("/dataset/distributions").then((r) => r.data);
export const postPredict = (data) =>
  api.post("/predict", data).then((r) => r.data);
