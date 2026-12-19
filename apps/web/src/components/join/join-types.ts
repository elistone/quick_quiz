/** Why the server refused a join, and which field it belongs to. */
export interface JoinServerError {
  field: 'gameCode' | 'teamName' | 'form';
  message: string;
}

/** Joining is two screens: the Game Code, then the Team name. */
export type JoinStep = 'code' | 'name';
