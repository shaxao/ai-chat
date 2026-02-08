import { Request, Response } from "express";
import { AppDataSource } from "../data-source";
import { User } from "../entity/User";
// import bcrypt from "bcrypt"; // In real app, use bcrypt
// import jwt from "jsonwebtoken"; // In real app, use jwt

export class AuthController {
  static register = async (req: Request, res: Response) => {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).send("Username and password are required");
      return;
    }

    const userRepository = AppDataSource.getRepository(User);

    // Check if user exists
    const existingUser = await userRepository.findOneBy({ username });
    if (existingUser) {
      res.status(409).send("Username already exists");
      return;
    }

    const user = new User();
    user.username = username;
    // user.password = await bcrypt.hash(password, 10);
    user.password = password; // WARNING: PLAIN TEXT FOR DEMO ONLY

    try {
      await userRepository.save(user);
      res.status(201).send("User created");
    } catch (error) {
      res.status(500).send("Error creating user");
    }
  };

  static login = async (req: Request, res: Response) => {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).send("Username and password are required");
      return;
    }

    const userRepository = AppDataSource.getRepository(User);
    let user: User | null;

    try {
      user = await userRepository.findOneBy({ username });
    } catch (error) {
      res.status(500).send("Error finding user");
      return;
    }

    if (!user) {
      res.status(401).send("Invalid credentials");
      return;
    }

    // if (!await bcrypt.compare(password, user.password)) {
    if (password !== user.password) { // WARNING: PLAIN TEXT FOR DEMO ONLY
      res.status(401).send("Invalid credentials");
      return;
    }

    // const token = jwt.sign({ userId: user.id, username: user.username }, process.env.JWT_SECRET!, { expiresIn: "1h" });
    const token = "dummy-jwt-token"; // DEMO ONLY

    res.send({ token, user: { id: user.id, username: user.username, role: user.role } });
  };
}
