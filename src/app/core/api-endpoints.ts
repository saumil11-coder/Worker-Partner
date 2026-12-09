import { environment } from "../../environments/environment";
import { RegisterAsCustomer } from "../register/register-as-customer/register-as-customer";


//Holds the full path for each API route, built from the base URL
export const API_ENDPOINTS = {
    RegisterAsCustomer: `${environment.apiUrl}/registercustomer`,
     verifyAadhar: `${environment.apiUrl}/verify/aadhar`,
  verifyPan: `${environment.apiUrl}/verify/pan`,
  RegisterAsEmployee: `${environment.apiUrl}/registeremployee`,
  loginEmployee: `${environment.apiUrl}/find/employee`,
  loginCustomer: `${environment.apiUrl}/find/customer`,
  services: `${environment.apiUrl}/find/catalogservice`,
  allprofessions: `${environment.apiUrl}/find/allcatalogservice`,
  getAllActiveAddresses: `${environment.apiUrl}/get/allActiveAddresses`,
 updateActiveAddress: `${environment.apiUrl}/update/allActiveAddress`,
  insertNewAddress: `${environment.apiUrl}/insert/newAddress`,
   deleteActiveAddress: `${environment.apiUrl}/delete/allActiveAddress`,
 getCustomerProfile: `${environment.apiUrl}/get/customerProfile`,          
updateCustomerProfile: `${environment.apiUrl}/update/customerProfile`,     
changeCustomerPassword: `${environment.apiUrl}/update/customerPassword`,  
getEmployeeProfile: `${environment.apiUrl}/get/employeeProfile`,         // [NEW]
updateEmployeeProfile: `${environment.apiUrl}/update/employeeProfile`,   // [NEW]
changeEmployeePassword: `${environment.apiUrl}/update/employeePassword`, // [NEW]

}