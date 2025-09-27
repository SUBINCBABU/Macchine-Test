
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private baseurl = 'http://13.210.33.250/api/';

  constructor(private client: HttpClient) {}

  
  private getAuthHeaders(token: string | null, companyId?: string): HttpHeaders {
    let headers = new HttpHeaders({
      'Accept': 'application/json'
    });

    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }

    if (companyId) {
      headers = headers.set('company_id', companyId);
    }

    return headers;
  }

 
 createUser(userData: any, companyId: string): Observable<any> {
  const token = localStorage.getItem('token');
  console.log("token", token);

  // If your backend expects JSON:
  return this.client.post<any>(`${this.baseurl}user`, userData, {
    headers: this.getAuthHeaders(token, companyId)
  });
  }


  updateUser(id: string, formData: FormData, companyId: string): Observable<any> {
    const token = localStorage.getItem('token');
    return this.client.post<any>(`${this.baseurl}user/${id}`, formData, {
      headers: this.getAuthHeaders(token, companyId)
    });
  }

  
  getUserById(id: string, companyId: string): Observable<any> {
    const token = localStorage.getItem('token');
    return this.client.get<any>(`${this.baseurl}user/${id}`, {
      headers: this.getAuthHeaders(token, companyId)
    });
  }

 
  deleteUser(id: string, companyId: string): Observable<any> {
    const token = localStorage.getItem('token');
    return this.client.delete<any>(`${this.baseurl}user/${id}`, {
      headers: this.getAuthHeaders(token, companyId)
    });
  }

 
  login(data: FormData): Observable<any> {
    return this.client.post<any>(`${this.baseurl}login`, data, {
      headers: new HttpHeaders({
        'Accept': 'application/json'
      })
    });
  }

  
  logout(): Observable<any> {
    const token = localStorage.getItem('token');
    return this.client.post<any>(`${this.baseurl}logout`, {}, {
      headers: this.getAuthHeaders(token || null)
    });
  }


  getUsers(companyId: string): Observable<any> {
    const token = localStorage.getItem('token');
    return this.client.get<any>(`${this.baseurl}user?status=1`, {
      headers: this.getAuthHeaders(token, companyId)
    });
  }

  
  uploadImage(file: File, companyId: string): Observable<any> {
    const token = localStorage.getItem('token');
    const formData = new FormData();
    formData.append('image', file);
    
    return this.client.post<any>(`${this.baseurl}upload-image`, formData, {
      headers: this.getAuthHeaders(token, companyId)
    });
  }
}