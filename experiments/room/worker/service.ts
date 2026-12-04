import { handleApi, type Env } from './api';
export { Quota } from './quota';
export default { fetch(request:Request,env:Env){ return handleApi(request,env); } };
