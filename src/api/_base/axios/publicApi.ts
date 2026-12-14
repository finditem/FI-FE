import axios from "axios";
import { applyBaseURL } from "./getBaseURL";

const publicApi = axios.create({
  timeout: 5000,
});

publicApi.interceptors.request.use(applyBaseURL);

export default publicApi;
