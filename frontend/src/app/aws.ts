import axios from "axios"

// all web traffic goes through this one instance
// replace the URL with the API Gateway endpoint once the back end is deployed
export const instance = axios.create({
  baseURL: 'https://XXXXXXXXXX.execute-api.us-east-1.amazonaws.com/prod/'
})