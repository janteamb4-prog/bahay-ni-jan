// Optional native C++ game-logic module for future expansion.
// The live multiplayer service currently runs on Node.js + Socket.IO for easy Render deployment.
#include <algorithm>
#include <cstdint>
#include <string>

namespace bahay {
int clamp_board_position(int current, int roll) {
    return std::clamp(current + roll, 0, 100);
}
bool reached_finish(int position) { return position >= 100; }
std::uint32_t next_seed(std::uint32_t seed) {
    // Small deterministic PRNG helper; seed on the server for reproducible tests.
    seed ^= seed << 13; seed ^= seed >> 17; seed ^= seed << 5;
    return seed;
}
}
