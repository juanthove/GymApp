package com.gymapp.service;

import com.gymapp.dto.request.UserRequest;
import com.gymapp.dto.request.UserSettingsRequest;
import com.gymapp.dto.response.UserResponse;
import com.gymapp.dto.response.WorkoutResponse;
import com.gymapp.exception.ConflictException;
import com.gymapp.exception.ResourceNotFoundException;
import com.gymapp.model.User;
import com.gymapp.model.UserLevel;
import com.gymapp.model.Workout;
import com.gymapp.model.WorkoutDay;
import com.gymapp.repository.UserRepository;
import com.gymapp.repository.WorkoutDayRepository;
import com.gymapp.repository.WorkoutRepository;
import com.gymapp.repository.UserLevelRepository;
import com.gymapp.repository.WorkoutSetRepository;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Service
public class UserServiceImpl implements UserService {

    private final Path userImagePath = Paths.get("uploads/users");

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private WorkoutRepository workoutRepository;

    @Autowired
    private UserLevelRepository userLevelRepository;

    @Autowired
    private WorkoutSetRepository workoutSetRepository;

    @Autowired
    private WorkoutDayRepository workoutDayRepository;

    @Autowired
    private UserAchievementService userAchievementService;

    @Override
    public List<UserResponse> getAllUsers() {
        return userRepository.findAllByOrderByNameAscSurnameAsc().stream().map(this::toResponse).toList();
    }

    @Override
    public UserResponse getUserById(Long id) {

        return toResponse(userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado")));
    }

    @Override
    public List<UserResponse> getLoggedUsers() {
        return userRepository.findByLogged(true)
                .stream()
                .map(user -> {
                    Long inProgressWorkoutDayId = null;

                    if (user.getCurrentWorkout() != null) {
                        inProgressWorkoutDayId = workoutDayRepository
                                .findFirstByWorkoutIdAndStartedAtIsNotNullAndFinishedAtIsNullOrderByDayOrder(
                                        user.getCurrentWorkout().getId())
                                .map(WorkoutDay::getId)
                                .orElse(null);
                    }

                    return toResponse(user, inProgressWorkoutDayId);
                })
                .toList();
    }

    @Override
    public List<UserResponse> getNotLoggedUsers() {
        return userRepository.findByLogged(false).stream().map(this::toResponse).toList();
    }

    @Override
    public List<UserResponse> searchUsers(String query) {

        return userRepository
                .findByNameContainingIgnoreCaseOrSurnameContainingIgnoreCase(query, query)
                .stream().map(this::toResponse).toList();
    }

    @Override
    public UserResponse createUser(UserRequest request) {

        try {
            User user = new User();
            user.setName(request.name());
            user.setSurname(request.surname());
            user.setGender(request.gender());
            user.setWeight(request.weight());
            user.setGymDaysPerWeek(request.gymDaysPerWeek());
            UserLevel level = userLevelRepository.findById(request.userLevelId())
                    .orElseThrow(() -> new ResourceNotFoundException("Nivel no encontrado"));
            user.setUserLevel(level);
            return toResponse(userRepository.save(user));
        } catch (DataIntegrityViolationException e) {
            throw new ConflictException("Ya existe un usuario con ese nombre y apellido");
        }
    }

    @Override
    public UserResponse updateUser(Long id, UserRequest request) {

        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        UserLevel level = userLevelRepository.findById(request.userLevelId())
                .orElseThrow(() -> new ResourceNotFoundException("Nivel no encontrado"));

        user.setName(request.name());
        user.setSurname(request.surname());
        user.setGender(request.gender());
        user.setWeight(request.weight());
        user.setGymDaysPerWeek(request.gymDaysPerWeek());
        user.setUserLevel(level);

        return toResponse(userRepository.save(user));
    }

    @Override
    public UserResponse setUserImage(Long id, MultipartFile file) throws IOException {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        Files.createDirectories(userImagePath);

        if (user.getImage() != null) {
            Files.deleteIfExists(userImagePath.resolve(user.getImage()));
        }

        String original = file.getOriginalFilename();
        if (original == null || !original.contains(".")) {
            throw new RuntimeException("Archivo invalido");
        }

        String ext = original.substring(original.lastIndexOf("."));
        String fileName = UUID.randomUUID() + ext;

        Files.copy(file.getInputStream(), userImagePath.resolve(fileName), StandardCopyOption.REPLACE_EXISTING);

        user.setImage(fileName);
        return toResponse(userRepository.save(user));
    }

    @Override
    public UserResponse deleteUserImage(Long id) throws IOException {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        if (user.getImage() != null) {
            Files.deleteIfExists(userImagePath.resolve(user.getImage()));
            user.setImage(null);
        }

        return toResponse(userRepository.save(user));
    }

    @Override
    public ResponseEntity<Resource> getUserImage(String filename) throws IOException {
        Path filePath = userImagePath.resolve(filename).normalize();
        Resource resource = new UrlResource(filePath.toUri());

        if (!resource.exists()) {
            throw new ResourceNotFoundException("Imagen de usuario no encontrada");
        }

        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(1, TimeUnit.HOURS).cachePrivate())
                .header(HttpHeaders.CONTENT_TYPE, Files.probeContentType(filePath))
                .body(resource);
    }

    @Override
    public UserResponse loginUser(Long id) {

        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        user.setLogged(true);

        userAchievementService.updateOutdatedAchievements(user);

        return toResponse(userRepository.save(user));
    }

    @Override
    public UserResponse logoutUser(Long id) {

        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        user.setLogged(false);

        return toResponse(userRepository.save(user));
    }

    @Override
    public UserResponse setCurrentWorkout(Long userId, Long workoutId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        Workout workout = workoutRepository.findById(workoutId)
                .orElseThrow(() -> new ResourceNotFoundException("Workout no encontrado"));

        user.setCurrentWorkout(workout);

        return toResponse(userRepository.save(user));
    }

    @Override
    public void deleteUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        try {
            if (user.getImage() != null) {
                Files.deleteIfExists(userImagePath.resolve(user.getImage()));
            }
        } catch (IOException e) {
            throw new RuntimeException(e);
        }

        userRepository.deleteById(id);
    }

    @Override
    public WorkoutResponse getCurrentWorkout(Long id) {

        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        if (user.getCurrentWorkout() == null) {
            throw new ResourceNotFoundException("El usuario no tiene workout actual");
        }

        return toWorkoutResponse(user.getCurrentWorkout());
    }

    @Override
    @Transactional
    public UserResponse updateUserSettings(Long id, UserSettingsRequest request) {

        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Usuario no encontrado"));

        if (request.registerSets() != null) {

            if (user.isRegisterSets() && !request.registerSets()) {

                if (user.getCurrentWorkout() != null) {
                    workoutSetRepository.deleteSetsFromInProgressIncompleteExercises(
                            user.getId(),
                            user.getCurrentWorkout().getId());
                }
            }

            user.setRegisterSets(request.registerSets());
        }

        user.setWeight(request.weight());

        return toResponse(userRepository.save(user));
    }

    // ToReponse normal
    private UserResponse toResponse(User user) {
        return toResponse(user, null);
    }

    // ToResponse para logged users que incluye el id del workout day en progreso
    private UserResponse toResponse(User user, Long inProgressWorkoutDayId) {
        Long currentWorkoutId = user.getCurrentWorkout() != null
                ? user.getCurrentWorkout().getId()
                : null;

        Long userLevelId = user.getUserLevel() != null
                ? user.getUserLevel().getId()
                : null;

        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getSurname(),
                user.getGender(),
                user.getWeight(),
                user.isLogged(),
                user.getGymDaysPerWeek(),
                user.getImage(),
                currentWorkoutId,
                userLevelId,
                user.isRegisterSets(),
                inProgressWorkoutDayId);
    }

    private WorkoutResponse toWorkoutResponse(Workout workout) {
        Long userId = workout.getUser() != null ? workout.getUser().getId() : null;
        return new WorkoutResponse(workout.getId(), workout.getName(), workout.getReps(),
                workout.getStartDate(), workout.getEndDate(), workout.getType(), workout.isSuperserie(), userId);
    }

}