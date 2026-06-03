class CentralLogger {
    constructor(token){
        this.token = token;
        this.url = 'http://4.224.186.213/evaluation-service/logs'
    }
    async sendLog(stack , level , packageScope, message){
        const payload = {
            stack: stack.toLowerCase(),
            level:level.toLowerCase(),
            package: packageScope.toLowerCase(),
            message:message
        };
        try{
            const response = await fetch(this.url,{
                method:'POST',
                headers:{
                    'Content-Type':'application/json',
                    'Authorization':`Bearer ${this.token}`
                },
                body:JSON.stringify(payload)
            });
            if(!response.ok){
                console.log(" Server Rejection",response.status);
            }
            
        }catch(error){
            console.log(`Logger Netork  Failed`,error.message)
        }
    }
}
module.exports = CentralLogger;