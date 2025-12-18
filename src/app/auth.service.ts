import { Injectable } from '@angular/core';

interface StaticUser {
  username: string;
  password: string;
  role?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {

  private readonly USERS: StaticUser[] = [
    { username: 'admin@visionbadminton.com', password: 'Admin@123', role: 'ADMIN1' },
    { username: 'gowtham', password: 'Admin@456', role: 'ADMIN2' },
    { username: 'changdra', password: 'Admin@789', role: 'ADMIN3' }
  ];

  private readonly SESSION_TIME = 30 * 60 * 1000;
  private readonly KEY = 'login_session';

  login(username: string, password: string): boolean {
    const user = this.USERS.find(
      u => u.username === username && u.password === password
    );
    if (!user) return false;

    localStorage.setItem(this.KEY, JSON.stringify({
      username: user.username,
      role: user.role,
      expiresAt: Date.now() + this.SESSION_TIME
    }));

    return true;
  }

  isAuthenticated(): boolean {
    const session = localStorage.getItem(this.KEY);
    if (!session) return false;

    const { expiresAt } = JSON.parse(session);
    if (Date.now() > expiresAt) {
      this.logout();
      return false;
    }
    return true;
  }

  getRole(): string | null {
    const session = localStorage.getItem(this.KEY);
    return session ? JSON.parse(session).role : null;
  }

  logout(): void {
    localStorage.removeItem(this.KEY);
  }
}
